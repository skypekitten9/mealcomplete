import type { AuthImplementation } from "./auth-implementation";
import { fakeAuth } from "./fake.server";

export function authImplementation(env: Env): AuthImplementation | null {
  if (env.AUTH === "fake") {
    if (env.WORKOS_API_KEY) {
      throw new Error("AUTH=fake refuses to run while WORKOS_API_KEY is set");
    }
    return fakeAuth;
  }
  return null;
}
