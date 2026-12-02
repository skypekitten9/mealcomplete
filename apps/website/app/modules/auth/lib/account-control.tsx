import { buttonVariants } from "@workspace/ui/components/button";
import { CircleUserIcon } from "lucide-react";
import { Link, useLocation, useRouteLoaderData } from "react-router";
import type { Account } from "./account";
import { withReturnPath } from "./return-path";

export function AccountControl() {
  // The root loader returns `{ account: getAccount(context) }`. Typed here rather than imported
  // from root.tsx, so the Module doesn't depend on the app that uses it.
  const account = useRouteLoaderData<{ account?: Account }>("root")?.account;
  const location = useLocation();

  if (account?.kind === "visitor") {
    return (
      <Link
        data-account
        to={withReturnPath("/sign-in", `${location.pathname}${location.search}`)}
        className={buttonVariants({ variant: "ghost" })}
      >
        Sign in
      </Link>
    );
  }
  if (account?.kind === "user") {
    return (
      <Link data-account to="/settings" className={buttonVariants({ variant: "ghost" })}>
        <CircleUserIcon data-icon="inline-start" />
        {account.username}
      </Link>
    );
  }
  return null;
}
