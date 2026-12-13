import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { cn } from "@workspace/ui/lib/utils";
import {
  ChevronsUpDownIcon,
  CircleUserIcon,
  LogInIcon,
  LogOutIcon,
  SettingsIcon,
} from "lucide-react";
import { Link, useLocation, useSubmit } from "react-router";
import { withReturnPath } from "./return-path";
import { signInPath } from "./sign-in-path";
import { useAccount } from "./use-account";

export function AccountMenu({ collapsed }: { collapsed: boolean }) {
  const account = useAccount();
  const location = useLocation();
  const submit = useSubmit();
  const row = cn(
    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm outline-hidden hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring",
    collapsed && "size-8 justify-center p-0",
  );

  if (account.kind === "visitor") {
    return (
      <Link
        data-account
        to={withReturnPath(signInPath, `${location.pathname}${location.search}`)}
        aria-label={collapsed ? "Sign in" : undefined}
        title={collapsed ? "Sign in" : undefined}
        className={row}
      >
        <LogInIcon className="size-4 shrink-0" />
        {!collapsed && <span className="flex-1">Sign in</span>}
      </Link>
    );
  }
  if (account.kind !== "user") return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-account
        aria-label={collapsed ? account.username : undefined}
        title={collapsed ? account.username : undefined}
        className={row}
      >
        <CircleUserIcon className="size-4 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{account.username}</span>
            <ChevronsUpDownIcon className="size-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Signed in as {account.username}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings" />}>
          <SettingsIcon />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => void submit(null, { method: "post", action: "/sign-out" })}
        >
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
