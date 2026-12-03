import { useLayoutEffect } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { defaultTheme, isDark, isTheme, systemDarkQuery, type Theme } from "./theme";

export const themeFetcherKey = "theme";

export function useTheme(): Theme {
  const saved = useRouteLoaderData<{ theme: Theme }>("root")?.theme ?? defaultTheme;
  const pending = useFetcher({ key: themeFetcherKey }).formData?.get("theme");
  return isTheme(pending) ? pending : saved;
}

export function useDocumentTheme(): Theme {
  const theme = useTheme();
  useLayoutEffect(() => {
    const dark = isDark(theme, matchMedia(systemDarkQuery).matches);
    document.documentElement.classList.toggle("dark", dark);
  }, [theme]);
  return theme;
}
