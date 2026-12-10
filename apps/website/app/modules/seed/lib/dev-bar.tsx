import { useLocation } from "react-router";
import { type Account, withReturnPath } from "~/modules/auth";
import { SeededUserForms } from "./seeded-user-forms";

function status(account: Account) {
  if (account.kind === "user") return `Signed in as ${account.username}`;
  if (account.kind === "choosing-username") return "Choosing a Username";
  return "Not signed in";
}

export function DevBar({ account }: { account: Account }) {
  const location = useLocation();
  if (location.pathname === "/sign-in") return null;
  const action = withReturnPath("/sign-in", `${location.pathname}${location.search}`);
  return (
    <aside
      data-dev-bar
      aria-label="Dev bar"
      className="fixed bottom-3 left-3 z-50 rounded-lg border bg-background/95 text-sm shadow-lg"
    >
      <details>
        <summary className="cursor-pointer px-3 py-2">
          <span className="font-medium">Dev</span> · {status(account)}
        </summary>
        <div className="w-72 border-t p-3">
          <p className="mb-2 text-xs text-muted-foreground">Switch to a seeded User</p>
          <SeededUserForms
            action={action}
            currentUsername={account.kind === "user" ? account.username : null}
          />
        </div>
      </details>
    </aside>
  );
}
