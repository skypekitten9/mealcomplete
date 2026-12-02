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
import { authImplementation } from "./implementation.server";
import { withReturnPath } from "./return-path";
import type { Account } from "./account";

export interface User {
  id: string;
  username: string;
  isAdmin: boolean;
}

interface AuthState {
  implementation: AuthImplementation | null;
  /** The signed-in WorkOS user id, set even before the User has picked a Username. */
  userId: string | null;
  user: User | null;
  /** The page being asked for, without React Router's `.data` details. */
  path: string;
}

const authContext = createContext<AuthState>();

export const usernameStepPath = "/choose-username";

/** Routes a signed-in User without a Username may still reach. */
const ownUngatedPatterns = [usernameStepPath, "/sign-in", "/callback", "/sign-out"];

export function createAuthMiddleware({
  ungatedPatterns,
}: {
  /** Resource routes, which aren't pages and so never send anyone to the Username step. */
  ungatedPatterns: string[];
}): MiddlewareFunction<Response> {
  // React Router's patterns have no leading slash ("sign-in").
  const withoutSlash = (pattern: string) => pattern.replace(/^\//, "");
  const ungated = new Set([...ownUngatedPatterns, ...ungatedPatterns].map(withoutSlash));
  return async ({ request, context, url, pattern }, next) => {
    const implementation = authImplementation(context.get(cloudflareContext).env);
    const userId = (await implementation?.readUserId(request)) ?? null;
    const user = userId ? await findUser(context, userId) : null;
    const path = `${url.pathname}${url.search}`;
    context.set(authContext, { implementation, userId, user, path });
    if (userId && !user && !ungated.has(withoutSlash(pattern))) {
      throw redirect(withReturnPath(usernameStepPath, path));
    }
    return next();
  };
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

/** Sends a visitor to sign in and back to this page. Without sign-in, the page doesn't exist. */
export function requireUser(context: Readonly<RouterContextProvider>): User {
  const { implementation, user, path } = authState(context);
  if (user) return user;
  if (!implementation) throw new Response("Not Found", { status: 404 });
  throw redirect(withReturnPath("/sign-in", path));
}

export function getAccount(context: Readonly<RouterContextProvider>): Account {
  const { implementation, userId, user } = authState(context);
  if (!implementation) return { kind: "unavailable" };
  if (user) return { kind: "user", username: user.username };
  return userId ? { kind: "choosing-username" } : { kind: "visitor" };
}
