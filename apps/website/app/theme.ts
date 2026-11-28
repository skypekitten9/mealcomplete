export const themes = ["light", "dark", "system"] as const;

/** The visitor's theme choice. "system" follows the operating system's color scheme. */
export type Theme = (typeof themes)[number];

export const defaultTheme: Theme = "system";

export function isTheme(value: unknown): value is Theme {
  return themes.includes(value as Theme);
}

/** Whether the page should render dark, given the choice and the system's color scheme. */
export function isDark(theme: Theme, systemPrefersDark: boolean) {
  return theme === "dark" || (theme === "system" && systemPrefersDark);
}

export const systemDarkQuery = "(prefers-color-scheme: dark)";

/**
 * Runs in the document head before the first paint. The server already renders the `dark` class
 * for an explicit choice, but only the browser knows the system's color scheme, so this applies it
 * for "system" and keeps it in sync when the system setting changes.
 */
export const systemThemeScript = `(() => {
  const root = document.documentElement;
  const query = matchMedia(${JSON.stringify(systemDarkQuery)});
  const apply = () => {
    if (root.dataset.theme === "system") root.classList.toggle("dark", query.matches);
  };
  apply();
  query.addEventListener("change", apply);
})();`;
