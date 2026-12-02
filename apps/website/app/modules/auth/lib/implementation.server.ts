import type { AuthImplementation } from "./auth-implementation";
import { fakeAuth } from "./fake.server";
import { workosAuth } from "./workos.server";

/** The WorkOS API key secret switches WorkOS on; without it, sign-in is unavailable. */
export function authImplementation(env: Env): AuthImplementation | null {
  if (env.AUTH === "fake") {
    if (env.WORKOS_API_KEY) {
      throw new Error("AUTH=fake refuses to run while WORKOS_API_KEY is set");
    }
    return fakeAuth;
  }
  if (env.WORKOS_API_KEY) return workosAuth(env);
  return null;
}
