import { buttonVariants } from "@workspace/ui/components/button";
import { CircleUserIcon } from "lucide-react";
import { Link, useLocation } from "react-router";
import { withReturnPath } from "./return-path";
import { signInPath } from "./sign-in-path";
import { useAccount } from "./use-account";

export function AccountControl() {
  const account = useAccount();
  const location = useLocation();

  if (account.kind === "visitor") {
    return (
      <Link
        data-account
        to={withReturnPath(signInPath, `${location.pathname}${location.search}`)}
        className={buttonVariants({ variant: "ghost" })}
      >
        Sign in
      </Link>
    );
  }
  if (account.kind === "user") {
    return (
      <Link data-account to="/settings" className={buttonVariants({ variant: "ghost" })}>
        <CircleUserIcon data-icon="inline-start" />
        {account.username}
      </Link>
    );
  }
  return null;
}
