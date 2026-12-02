import { vi } from "vite-plus/test";
import { Browser, origin, requestWith } from "./http";

const apiOrigin = "https://api.workos.com";

function base64url(input: string | ArrayBuffer) {
  const raw = typeof input === "string" ? input : String.fromCharCode(...new Uint8Array(input));
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

interface FakeSession {
  userId: string;
  sessionId: string;
}

/**
 * WorkOS's API as far as the app uses it: the code exchange, refresh, the JWKS that access tokens
 * are verified against, and deleting a user. Installed as the global fetch, which both the SDK and
 * its JWT library call.
 */
export class FakeWorkos {
  // Each fake gets its own client id, so the Worker builds a fresh SDK client (and JWKS cache) that
  // calls this fake rather than one from an earlier test.
  readonly clientId = `client_test_${crypto.randomUUID()}`;
  readonly bindings: Partial<Env> = {
    AUTH: undefined,
    WORKOS_CLIENT_ID: this.clientId,
    WORKOS_API_KEY: "sk_test_fake",
    WORKOS_REDIRECT_URI: `${origin}/callback`,
    // Exactly the 32 characters WorkOS requires at least.
    WORKOS_COOKIE_PASSWORD: "a-cookie-password-of-32-chars!!!",
  };
  /** Seconds an access token lives; negative mints tokens that have already expired. */
  accessTokenLifetime = 300;
  refreshOutcome: "ok" | "session-ended" | "unavailable" = "ok";
  deleteFails = false;
  /** Off, the keys that access tokens are checked against can't be fetched. */
  jwksAvailable = true;
  readonly deletedUsers: string[] = [];
  refreshes = 0;

  private codes = new Map<string, string>();
  private refreshTokens = new Map<string, FakeSession>();
  private keys = crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  ) as Promise<CryptoKeyPair>;

  install() {
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) =>
      this.handle(new Request(input, init)),
    );
    return this;
  }

  /** A code the hosted sign-in page would hand back to the callback for this user. */
  issueCode(userId: string) {
    const code = `code_${crypto.randomUUID()}`;
    this.codes.set(code, userId);
    return code;
  }

  private async handle(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.origin !== apiOrigin) throw new Error(`Unexpected fetch to ${request.url}`);

    if (request.method === "GET" && url.pathname === `/sso/jwks/${this.clientId}`) {
      if (!this.jwksAvailable) return Response.json({ message: "Unavailable" }, { status: 503 });
      const jwk = await crypto.subtle.exportKey("jwk", (await this.keys).publicKey);
      return Response.json({ keys: [{ ...jwk, kid: "key_test", alg: "RS256", use: "sig" }] });
    }

    if (request.method === "POST" && url.pathname === "/user_management/authenticate") {
      return this.authenticate((await request.json()) as Record<string, string>);
    }

    const deletion = url.pathname.match(/^\/user_management\/users\/([^/]+)$/);
    if (request.method === "DELETE" && deletion) {
      if (this.deleteFails) return Response.json({ message: "Internal error" }, { status: 500 });
      this.deletedUsers.push(decodeURIComponent(deletion[1] ?? ""));
      return new Response(null, { status: 202 });
    }

    return Response.json({ message: "Not found" }, { status: 404 });
  }

  private async authenticate(body: Record<string, string>) {
    if (body.client_id !== this.clientId || body.client_secret !== this.bindings.WORKOS_API_KEY) {
      return Response.json({ error: "invalid_client" }, { status: 401 });
    }
    if (body.grant_type === "authorization_code") {
      const userId = this.codes.get(body.code ?? "");
      if (!userId) return Response.json({ error: "invalid_grant" }, { status: 400 });
      this.codes.delete(body.code ?? "");
      return this.signedIn({ userId, sessionId: `session_${crypto.randomUUID()}` });
    }
    if (body.grant_type === "refresh_token") {
      this.refreshes++;
      if (this.refreshOutcome === "unavailable") {
        return Response.json({ message: "Unavailable" }, { status: 503 });
      }
      const session = this.refreshTokens.get(body.refresh_token ?? "");
      if (!session || this.refreshOutcome === "session-ended") {
        return Response.json({ error: "invalid_grant" }, { status: 400 });
      }
      this.refreshTokens.delete(body.refresh_token ?? "");
      return this.signedIn(session);
    }
    return Response.json({ error: "unsupported_grant_type" }, { status: 400 });
  }

  private async signedIn(session: FakeSession) {
    const refreshToken = `refresh_${crypto.randomUUID()}`;
    this.refreshTokens.set(refreshToken, session);
    const now = new Date().toISOString();
    return Response.json({
      user: {
        object: "user",
        id: session.userId,
        email: `${session.userId}@example.com`,
        email_verified: true,
        first_name: null,
        last_name: null,
        profile_picture_url: null,
        created_at: now,
        updated_at: now,
      },
      access_token: await this.accessToken(session),
      refresh_token: refreshToken,
      authentication_method: "Password",
    });
  }

  private async accessToken({ userId, sessionId }: FakeSession) {
    const now = Math.floor(Date.now() / 1000);
    const header = base64url(JSON.stringify({ alg: "RS256", kid: "key_test", typ: "JWT" }));
    const payload = base64url(
      JSON.stringify({
        iss: apiOrigin,
        sub: userId,
        sid: sessionId,
        iat: now - 600,
        auth_time: now - 600,
        exp: now + this.accessTokenLifetime,
      }),
    );
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      (await this.keys).privateKey,
      new TextEncoder().encode(`${header}.${payload}`),
    );
    return `${header}.${payload}.${base64url(signature)}`;
  }
}

export function workosBrowser(workos: FakeWorkos) {
  return new Browser((path, init) => requestWith(workos.bindings, path, init));
}

/** Goes through the hosted sign-in page and back, as `userId`. Returns the callback's response. */
export async function signInThroughWorkos(
  browser: Browser,
  workos: FakeWorkos,
  userId: string,
  returnTo = "/",
) {
  const start = await browser.request(`/sign-in?${new URLSearchParams({ returnTo })}`);
  const hosted = new URL(start.headers.get("Location") ?? "");
  const state = hosted.searchParams.get("state") ?? "";
  return browser.request(
    `/callback?${new URLSearchParams({ code: workos.issueCode(userId), state })}`,
  );
}
