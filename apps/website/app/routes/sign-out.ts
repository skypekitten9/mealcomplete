import { signOut } from "../modules/auth/index.server";
import type { Route } from "./+types/sign-out";

export function action({ context, request }: Route.ActionArgs) {
  return signOut(context, request);
}
