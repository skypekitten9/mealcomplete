import { data } from "react-router";
import { isTheme } from "../theme";
import { serializeTheme } from "../theme.server";
import type { Route } from "./+types/theme";

/** Remembers the visitor's theme choice. The root loader revalidates and renders it. */
export async function action({ request }: Route.ActionArgs) {
  const theme = (await request.formData()).get("theme");
  if (!isTheme(theme)) throw data("Invalid theme", { status: 400 });
  return data(null, { headers: { "Set-Cookie": await serializeTheme(theme) } });
}
