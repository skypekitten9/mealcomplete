import { useLayoutEffect } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import type { loader as rootLoader } from "./root";
import { defaultTheme, isDark, isTheme, systemDarkQuery, type Theme } from "./theme";

/** Shared by every form that changes the theme, so the page can show the choice before it saves. */
export const themeFetcherKey = "theme";

/** The visitor's theme choice, including one that is still being saved. */
export function useTheme(): Theme {
  const saved = useRouteLoaderData<typeof rootLoader>("root")?.theme ?? defaultTheme;
  const pending = useFetcher({ key: themeFetcherKey }).formData?.get("theme");
  return isTheme(pending) ? pending : saved;
}

/**
 * Keeps the `dark` class on `<html>` in step with the theme after hydration. React only touches the
 * class when its rendered value changes, so switching between "system" and an explicit choice
 * would otherwise leave a class set by the head script behind.
 */
export function useApplyTheme(theme: Theme) {
  useLayoutEffect(() => {
    const dark = isDark(theme, matchMedia(systemDarkQuery).matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);
}
