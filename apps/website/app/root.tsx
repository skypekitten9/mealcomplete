import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";
import type { Route } from "./+types/root";
import "./app.css";
import { createAuthMiddleware, getAccount, usesFakeSignIn } from "./modules/auth/index.server";
import { Notices } from "./modules/notices";
import { DevBar } from "./modules/seed";
import { getNotice, noticeMiddleware } from "./modules/notices/index.server";
import { systemThemeScript, useDocumentTheme } from "./modules/theme";
import { getTheme } from "./modules/theme/index.server";

export const middleware: Route.MiddlewareFunction[] = [
  createAuthMiddleware({ ungatedPatterns: ["/health", "/theme"] }),
  noticeMiddleware,
];

export async function loader({ request, context }: Route.LoaderArgs) {
  return {
    theme: await getTheme(request),
    account: getAccount(context),
    notice: getNotice(context),
    fakeSignIn: usesFakeSignIn(context),
  };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const theme = useDocumentTheme();
  const rootData = useRouteLoaderData<typeof loader>("root");
  const notice = rootData?.notice ?? null;
  return (
    <html
      lang="en"
      data-theme={theme}
      className={theme === "dark" ? "dark" : undefined}
      suppressHydrationWarning
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script dangerouslySetInnerHTML={{ __html: systemThemeScript }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <Notices notice={notice} theme={theme} />
        {rootData?.fakeSignIn && <DevBar account={rootData.account} />}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Error";
  let details = "An unexpected error occurred.";
  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404 ? "The requested page could not be found." : error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
  }
  return (
    <main className="mx-auto max-w-md p-8">
      <h1 className="font-heading text-2xl font-medium">{message}</h1>
      <p className="text-muted-foreground">{details}</p>
    </main>
  );
}
