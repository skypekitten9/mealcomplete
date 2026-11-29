import { useLayoutEffect } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { defaultTheme, isDark, isTheme, systemDarkQuery, type Theme } from "./theme";

export const themeFetcherKey = "theme";

export function useTheme(): Theme {
  // The root loader returns `{ theme: await getTheme(request) }`. Typed here rather than imported
  // from root.tsx, so the Module doesn't depend on the app that uses it.
  const saved = useRouteLoaderData<{ theme: Theme }>("root")?.theme ?? defaultTheme;
  const pending = useFetcher({ key: themeFetcherKey }).formData?.get("theme");
  return isTheme(pending) ? pending : saved;
}

/**
 * Keeps the `dark` class on `<html>` in step with the theme after hydration. React only touches the
 * class when its rendered value changes, so switching between "system" and an explicit choice
 * would otherwise leave a class set by the head script behind.
 */
export function useDocumentTheme(): Theme {
  const theme = useTheme();
  useLayoutEffect(() => {
    const dark = isDark(theme, matchMedia(systemDarkQuery).matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);
  return theme;
}
