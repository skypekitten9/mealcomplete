import { eq } from "drizzle-orm";
import {
  createContext,
  redirect,
  type MiddlewareFunction,
  type RouterContextProvider,
} from "react-router";
import { cloudflareContext } from "~/context";
import { getDb } from "~/db/client.server";
import { user as userTable } from "~/db/schema";
import type { AuthImplementation } from "./auth-implementation";
import { fakeAuth } from "./fake.server";
import { authImplementation } from "./implementation.server";
import { withReturnPath } from "./return-path";
import { signInPath } from "./sign-in-path";
import type { Account } from "./account";

export interface User {
  id: string;
  username: string;
  isAdmin: boolean;
}

interface AuthState {
  implementation: AuthImplementation | null;
  userId: string | null;
  user: User | null;
  path: string;
}

const authContext = createContext<AuthState>();

export const usernameStepPath = "/choose-username";

const ownUngatedPatterns = [usernameStepPath, signInPath, "/callback", "/sign-out"];

export function createAuthMiddleware({
  ungatedPatterns,
}: {
  ungatedPatterns: string[];
}): MiddlewareFunction<Response> {
  const withoutSlash = (pattern: string) => pattern.replace(/^\//, "");
  const ungated = new Set([...ownUngatedPatterns, ...ungatedPatterns].map(withoutSlash));
  return async ({ request, context, url, pattern }, next) => {
    const implementation = authImplementation(context.get(cloudflareContext).env);
    const session = (await implementation?.readSession(request)) ?? {
      userId: null,
      headers: new Headers(),
    };
    const { userId } = session;
    const user = userId ? await findUser(context, userId) : null;
    const path = `${url.pathname}${url.search}`;
    context.set(authContext, { implementation, userId, user, path });
    if (userId && !user && !ungated.has(withoutSlash(pattern))) {
      throw withSessionCookies(redirect(withReturnPath(usernameStepPath, path)), session.headers);
    }
    return withSessionCookies(await next(), session.headers);
  };
}

function withSessionCookies(response: Response, sessionHeaders: Headers) {
  const sessionCookies = sessionHeaders.getSetCookie();
  if (sessionCookies.length === 0) return response;
  const ownCookies = response.headers.getSetCookie();
  response.headers.delete("Set-Cookie");
  for (const cookie of [...sessionCookies, ...ownCookies]) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
}

async function findUser(context: Readonly<RouterContextProvider>, id: string) {
  const row = await getDb(context)
    .select({ id: userTable.id, username: userTable.username, isAdmin: userTable.isAdmin })
    .from(userTable)
    .where(eq(userTable.id, id))
    .get();
  return row ?? null;
}

export function authState(context: Readonly<RouterContextProvider>) {
  return context.get(authContext);
}

export function getUser(context: Readonly<RouterContextProvider>): User | null {
  return authState(context).user;
}

export function requireUser(context: Readonly<RouterContextProvider>): User {
  const { implementation, user, path } = authState(context);
  if (user) return user;
  if (!implementation) throw new Response("Not Found", { status: 404 });
  throw signInRedirect(path);
}

export function signInRedirect(returnTo: string) {
  return redirect(withReturnPath(signInPath, returnTo));
}

export function getAccount(context: Readonly<RouterContextProvider>): Account {
  const { implementation, userId, user } = authState(context);
  if (!implementation) return { kind: "unavailable" };
  if (user) return { kind: "user", username: user.username };
  return userId ? { kind: "choosing-username" } : { kind: "visitor" };
}

export function usesFakeSignIn(context: Readonly<RouterContextProvider>) {
  return authState(context).implementation === fakeAuth;
}
