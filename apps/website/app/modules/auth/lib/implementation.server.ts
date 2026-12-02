import type { AuthImplementation } from "./auth-implementation";
import { fakeAuth } from "./fake.server";
import { workosAuth } from "./workos.server";

export function authImplementation(env: Env): AuthImplementation | null {
  if (env.AUTH === "fake") {
    if (env.WORKOS_API_KEY) {
      throw new Error("AUTH=fake refuses to run while WORKOS_API_KEY is set");
    }
    return fakeAuth;
  }
  // The secret decides, not the vars: those are in wrangler.jsonc, so every environment has them.
  if (env.WORKOS_API_KEY) return workosAuth(env);
  return null;
}
