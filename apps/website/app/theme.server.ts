import { createCookie } from "react-router";
import { defaultTheme, isTheme, type Theme } from "./theme";

const themeCookie = createCookie("theme", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 365,
});

export async function getTheme(request: Request): Promise<Theme> {
  const value: unknown = await themeCookie.parse(request.headers.get("Cookie"));
  return isTheme(value) ? value : defaultTheme;
}

export function serializeTheme(theme: Theme) {
  return themeCookie.serialize(theme);
}
