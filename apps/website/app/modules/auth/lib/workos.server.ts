import { WorkOS, type CookieSession } from "@workos-inc/node";
import { createCookie, redirect } from "react-router";
import type { AuthImplementation } from "./auth-implementation";
import { safeReturnPath } from "./return-path";

interface WorkosConfig {
  apiKey: string;
  clientId: string;
  redirectUri: string;
  cookiePassword: string;
}

function workosConfig(env: Env): WorkosConfig {
  const config = {
    apiKey: env.WORKOS_API_KEY,
    clientId: env.WORKOS_CLIENT_ID,
    redirectUri: env.WORKOS_REDIRECT_URI,
    cookiePassword: env.WORKOS_COOKIE_PASSWORD,
  };
  const missing = Object.entries(config).filter(([, value]) => !value);
  if (missing.length > 0) {
    throw new Error(`WorkOS is missing ${missing.map(([name]) => name).join(", ")}`);
  }
  // WorkOS's session sealing needs at least 32 characters; failing here says why.
  if (config.cookiePassword!.length < 32) {
    throw new Error("WORKOS_COOKIE_PASSWORD must be at least 32 characters");
  }
  return config as WorkosConfig;
}

// One per isolate, so the JWKS that access tokens are checked against is fetched once, not per
// request. Keyed by the config, which differs between tests.
let cached: { key: string; auth: AuthImplementation } | undefined;

export function workosAuth(env: Env): AuthImplementation {
  const config = workosConfig(env);
  const key = JSON.stringify(config);
  if (cached?.key !== key) cached = { key, auth: createWorkosAuth(config) };
  return cached.auth;
}

// The sealed WorkOS session: encrypted with the cookie password, so it can't be read or forged.
// Browsers cap a cookie's life at 400 days; WorkOS's own session length decides when it ends.
const sessionCookie = createCookie("wos_session", {
  path: "/",
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  maxAge: 400 * 24 * 60 * 60,
});

/**
 * Ties the callback to a sign-in this browser started, so nobody can sign a visitor into their own
 * account by sending them a callback link. Also carries the return path, which the state would
 * otherwise have to.
 */
function signInCookie(cookiePassword: string) {
  return createCookie("wos_sign_in", {
    path: "/callback",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 10 * 60,
    secrets: [cookiePassword],
  });
}

function unavailable(error: unknown) {
  console.error("WorkOS couldn't be reached", error);
  return new Response("Sign-in is unavailable for a moment. Try again shortly.", { status: 503 });
}

interface PendingSignIn {
  state: string;
  returnTo: string;
}

function createWorkosAuth(config: WorkosConfig): AuthImplementation {
  // No retries: they'd back off for seconds while a visitor waits on a page. A failed call answers
  // "try again" instead, and the visitor's retry is the retry.
  const { userManagement } = new WorkOS(config.apiKey, {
    clientId: config.clientId,
    maxRetries: 0,
  });
  const home = new URL("/", config.redirectUri).href;
  const pendingSignIn = signInCookie(config.cookiePassword);

  async function readPendingSignIn(request: Request): Promise<PendingSignIn | null> {
    const value: unknown = await pendingSignIn.parse(request.headers.get("Cookie"));
    if (typeof value !== "object" || value === null) return null;
    const { state, returnTo } = value as Partial<PendingSignIn>;
    return typeof state === "string" ? { state, returnTo: safeReturnPath(returnTo) } : null;
  }

  /** A cookie that can't be unsealed (say, after the cookie password changed) is unreadable. */
  async function loadSession(request: Request): Promise<CookieSession | "none" | "unreadable"> {
    const sessionData: unknown = await sessionCookie.parse(request.headers.get("Cookie"));
    if (typeof sessionData !== "string") return "none";
    const options = { sessionData, cookiePassword: config.cookiePassword };
    // Unsealing with the wrong password comes back empty rather than failing.
    const unsealed = await userManagement.getSessionFromCookie(options).catch(() => undefined);
    if (!unsealed?.accessToken) return "unreadable";
    return userManagement.loadSealedSession(options);
  }

  async function startSignIn(returnTo: string): Promise<never> {
    const state = crypto.randomUUID();
    const url = userManagement.getAuthorizationUrl({
      provider: "authkit",
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      state,
    });
    throw redirect(url, {
      headers: { "Set-Cookie": await pendingSignIn.serialize({ state, returnTo }) },
    });
  }

  return {
    async readSession(request) {
      const session = await loadSession(request);
      if (session === "none") return { userId: null, headers: new Headers() };
      if (session === "unreadable")
        return { userId: null, headers: await this.endSession(request) };

      // The cookie unsealed, so anything thrown from here on is WorkOS (or its keys) being out of
      // reach, which keeps the session for the next try.
      const current = await session.authenticate().catch((error: unknown) => {
        throw unavailable(error);
      });
      if (current.authenticated) return { userId: current.user.id, headers: new Headers() };

      // An expired access token is no reason to sign anyone out: only an ended session is.
      const refreshed =
        current.reason === "invalid_jwt"
          ? await session.refresh().catch((error: unknown) => {
              throw unavailable(error);
            })
          : current;
      if (refreshed.authenticated && refreshed.sealedSession) {
        const headers = new Headers({
          "Set-Cookie": await sessionCookie.serialize(refreshed.sealedSession),
        });
        return { userId: refreshed.user.id, headers };
      }
      if ("retryable" in refreshed && refreshed.retryable) throw unavailable(refreshed.reason);
      return { userId: null, headers: await this.endSession(request) };
    },

    signInPage: startSignIn,

    async signIn(_request, returnTo) {
      return startSignIn(returnTo);
    },

    async callback(request) {
      const params = new URL(request.url).searchParams;
      const pending = await readPendingSignIn(request);
      const code = params.get("code");
      if (!pending || !code || params.get("state") !== pending.state) {
        throw new Response("This sign-in link has expired. Sign in again.", { status: 400 });
      }
      const { sealedSession } = await userManagement.authenticateWithCode({
        clientId: config.clientId,
        code,
        session: { sealSession: true, cookiePassword: config.cookiePassword },
      });
      const headers = new Headers();
      headers.append("Set-Cookie", await sessionCookie.serialize(sealedSession));
      headers.append("Set-Cookie", await pendingSignIn.serialize("", { maxAge: 0 }));
      return redirect(pending.returnTo, { headers });
    },

    async signOut(request) {
      const headers = await this.endSession(request);
      const session = await loadSession(request);
      if (typeof session === "string") return redirect("/", { headers });
      // Works with an expired access token too: WorkOS only needs the session id from it.
      return redirect(await session.getLogoutUrl({ returnTo: home }), { headers });
    },

    async deleteUser(userId) {
      await userManagement.deleteUser(userId);
    },

    async endSession() {
      return new Headers({ "Set-Cookie": await sessionCookie.serialize("", { maxAge: 0 }) });
    },
  };
}
