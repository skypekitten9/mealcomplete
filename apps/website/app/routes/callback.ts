import { callback } from "../modules/auth/index.server";
import type { Route } from "./+types/callback";

export function loader({ context, request }: Route.LoaderArgs) {
  return callback(context, request);
}
