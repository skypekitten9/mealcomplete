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
  if (config.cookiePassword!.length < 32) {
    throw new Error("WORKOS_COOKIE_PASSWORD must be at least 32 characters");
  }
  return config as WorkosConfig;
}

let cached: { key: string; auth: AuthImplementation } | undefined;

export function workosAuth(env: Env): AuthImplementation {
  const config = workosConfig(env);
  const key = JSON.stringify(config);
  if (cached?.key !== key) cached = { key, auth: createWorkosAuth(config) };
  return cached.auth;
}

const sessionCookie = createCookie("wos_session", {
  path: "/",
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  maxAge: 400 * 24 * 60 * 60,
});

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

  async function loadSession(request: Request): Promise<CookieSession | "none" | "unreadable"> {
    const sessionData: unknown = await sessionCookie.parse(request.headers.get("Cookie"));
    if (typeof sessionData !== "string") return "none";
    const options = { sessionData, cookiePassword: config.cookiePassword };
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

      const current = await session.authenticate().catch((error: unknown) => {
        throw unavailable(error);
      });
      if (current.authenticated) return { userId: current.user.id, headers: new Headers() };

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
