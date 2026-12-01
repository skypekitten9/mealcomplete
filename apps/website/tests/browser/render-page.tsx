import { useSyncExternalStore, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { createRoutesStub } from "react-router";
import type { loader as rootLoader } from "~/root";

export { allowConsoleMessages } from "./console-guard";

type RootLoaderData = Awaited<ReturnType<typeof rootLoader>>;

const mounted: (() => void)[] = [];

export function unmountPages() {
  for (const unmount of mounted.splice(0)) unmount();
}

/**
 * Renders a Module's page inside a router shaped like the app's: a "root" route with the theme
 * loader data, and a `/theme` action that the root loader then reads back, as the theme cookie
 * does. `rerender` swaps the page's element without remounting the router, as React Router does
 * when navigating between two URLs of the same route.
 */
export function renderPage(element: ReactElement) {
  let current = element;
  let rootData: RootLoaderData = {
    theme: "light",
    account: { kind: "unavailable" },
    notice: null,
  };
  const listeners = new Set<() => void>();

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function Page() {
    return useSyncExternalStore(subscribe, () => current);
  }

  const Stub = createRoutesStub([
    {
      id: "root",
      path: "/",
      loader: () => rootData,
      HydrateFallback: () => null,
      Component: Page,
      children: [
        {
          path: "theme",
          async action({ request }) {
            // Only ThemeToggle submits here, with a value it picked from the real list of themes.
            const theme = (await request.formData()).get("theme") as RootLoaderData["theme"];
            rootData = { ...rootData, theme };
            return null;
          },
        },
      ],
    },
  ]);

  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  root.render(<Stub hydrationData={{ loaderData: { root: rootData } }} />);
  mounted.push(() => {
    root.unmount();
    container.remove();
  });

  return {
    rerender: (next: ReactElement) => {
      current = next;
      for (const listener of listeners) listener();
    },
  };
}
