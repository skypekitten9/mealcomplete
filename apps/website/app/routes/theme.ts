import { changeTheme } from "../modules/theme/index.server";
import type { Route } from "./+types/theme";

export function action({ request }: Route.ActionArgs) {
  return changeTheme(request);
}
