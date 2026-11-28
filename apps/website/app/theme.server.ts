import { createCookie } from "react-router";
import { defaultTheme, isTheme, type Theme } from "./theme";

const themeCookie = createCookie("theme", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 365,
});

/** Reads the theme choice from the request, falling back to the default when unset or invalid. */
export async function getTheme(request: Request): Promise<Theme> {
  const value: unknown = await themeCookie.parse(request.headers.get("Cookie"));
  return isTheme(value) ? value : defaultTheme;
}

/** Returns a `Set-Cookie` header value that remembers the theme choice. */
export function serializeTheme(theme: Theme) {
  return themeCookie.serialize(theme);
}
