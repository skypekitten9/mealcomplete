// PROTOTYPE — throwaway. Three Shell variants on the real /meals and /settings routes,
// switchable via ?shell=A|B|C. Hand-rolled sidebar (not shadcn Sidebar) to judge structure only.
import { Badge } from "@workspace/ui/components/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { Button } from "@workspace/ui/components/button";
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
  CalendarDaysIcon,
  ChevronsUpDownIcon,
  CircleUserIcon,
  LeafIcon,
  LogInIcon,
  LogOutIcon,
  MenuIcon,
  PanelLeftIcon,
  SettingsIcon,
  UtensilsIcon,
  XIcon,
} from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useMatches, useSubmit } from "react-router";
import { signInPath, useAccount } from "~/modules/auth";
import { CelebrateButton } from "~/modules/celebrate";
import { ThemeToggle } from "~/modules/theme";
import { PrototypeSwitcher, shellVariants, useVariant } from "./prototype-switcher";

export function PrototypeShell() {
  const variant = useVariant("shell", shellVariants);
  return (
    <>
      {variant === "A" && <VariantA />}
      {variant === "B" && <VariantB />}
      {variant === "C" && <VariantC />}
      <PrototypeSwitcher />
    </>
  );
}

// ---------- shared bits ----------

const nav = [
  { label: "Meals", to: "/meals", Icon: UtensilsIcon },
  { label: "Meal Plans", to: null, Icon: CalendarDaysIcon },
] as const;

function useIsActive() {
  const { pathname } = useLocation();
  return (to: string) => pathname === to || pathname.startsWith(`${to}/`);
}

type Crumb = { label: string; to?: string };

// Prototype shortcut: the real thing reads route `handle`s instead.
function useCrumbs(): Crumb[] {
  const match = useMatches().at(-1);
  const data = match?.loaderData as Record<string, any> | undefined;
  switch (match?.id) {
    case "routes/meals":
      return [{ label: "Meals" }];
    case "routes/meal":
      return [{ label: "Meals", to: "/meals" }, { label: data?.name ?? "Meal" }];
    case "routes/new-meal":
      return [{ label: "Meals", to: "/meals" }, { label: "New Meal" }];
    case "routes/edit-meal":
      return [
        { label: "Meals", to: "/meals" },
        { label: data?.meal?.name ?? "Meal", to: `/meals/${data?.meal?.id}` },
        { label: "Edit" },
      ];
    case "routes/settings":
      return [{ label: "Settings" }];
    default:
      return [];
  }
}

function Crumbs() {
  const crumbs = useCrumbs();
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={i}>
              {i > 0 && <BreadcrumbSeparator className="hidden sm:block" />}
              <BreadcrumbItem className={cn(!last && "hidden sm:inline-flex", "min-w-0")}>
                {last || !crumb.to ? (
                  <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link to={crumb.to} />}>{crumb.label}</BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/meals" className="flex items-center gap-2 font-medium text-brand">
      <LeafIcon className="size-5 shrink-0" />
      {!compact && <span>Mealcomplete</span>}
    </Link>
  );
}

function SidebarAccount({ collapsed = false }: { collapsed?: boolean }) {
  const account = useAccount();
  const submit = useSubmit();
  const location = useLocation();
  const look = cn(
    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-sidebar-accent",
    collapsed && "justify-center px-0",
  );
  if (account.kind === "visitor") {
    const returnTo = `${location.pathname}${location.search}`;
    return (
      <Link
        data-account
        to={`${signInPath}?${new URLSearchParams({ returnTo })}`}
        title={collapsed ? "Sign in" : undefined}
        className={look}
      >
        <LogInIcon className="size-4 shrink-0" />
        {!collapsed && <span className="flex-1">Sign in</span>}
      </Link>
    );
  }
  if (account.kind !== "user") return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={look} title={collapsed ? account.username : undefined}>
        <CircleUserIcon className="size-4 shrink-0" />
        {!collapsed && (
          <>
            <span className="flex-1 truncate">{account.username}</span>
            <ChevronsUpDownIcon className="size-4 text-muted-foreground" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top">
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

function NavItems({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const isActive = useIsActive();
  return (
    <nav className="flex flex-col gap-1">
      {nav.map(({ label, to, Icon }) =>
        to ? (
          <Link
            key={label}
            to={to}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm hover:bg-sidebar-accent",
              isActive(to) && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && label}
          </Link>
        ) : (
          <span
            key={label}
            title={collapsed ? `${label} (soon)` : undefined}
            className="flex cursor-not-allowed items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground"
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && (
              <>
                {label}
                <Badge variant="outline" className="ml-auto">
                  Soon
                </Badge>
              </>
            )}
          </span>
        ),
      )}
    </nav>
  );
}

function Actions(_: { account?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <CelebrateButton />
      <ThemeToggle />
    </div>
  );
}

function MobileSheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="absolute inset-y-0 left-0 flex w-72 flex-col gap-4 bg-sidebar p-3 shadow-xl">
        <div className="flex items-center justify-between px-1">
          <Brand />
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close menu">
            <XIcon />
          </Button>
        </div>
        {children}
      </aside>
    </div>
  );
}

const content = "mx-auto w-full max-w-5xl px-4 pt-10 pb-24";

// ---------- Variant A: classic sidebar + top bar (the agreed design) ----------

function VariantA() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="flex min-h-svh">
      <aside
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 flex-col gap-4 border-r bg-sidebar p-3 transition-[width] md:flex",
          collapsed ? "w-15" : "w-60",
        )}
      >
        <div className="flex h-9 items-center px-2">
          <Brand compact={collapsed} />
        </div>
        <NavItems collapsed={collapsed} />
        <div className="flex-1" />
        <SidebarAccount collapsed={collapsed} />
      </aside>
      <MobileSheet open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <NavItems onNavigate={() => setMobileOpen(false)} />
        <div className="flex-1" />
        <SidebarAccount />
      </MobileSheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
          >
            <PanelLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <PanelLeftIcon />
          </Button>
          <div className="h-4 w-px bg-border" />
          <Crumbs />
          <div className="flex-1" />
          <Actions />
        </header>
        <main className={content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// ---------- Variant B: no sidebar, nav lives in the top bar ----------

function VariantB() {
  const isActive = useIsActive();
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <MenuIcon />
          </Button>
          <Brand />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map(({ label, to }) =>
              to ? (
                <Link
                  key={label}
                  to={to}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm hover:bg-muted",
                    isActive(to) ? "bg-muted font-medium" : "text-muted-foreground",
                  )}
                >
                  {label}
                </Link>
              ) : (
                <span
                  key={label}
                  className="cursor-not-allowed px-3 py-1.5 text-sm text-muted-foreground/60"
                >
                  {label}
                </span>
              ),
            )}
          </nav>
          <div className="flex-1" />
          <Actions />
        </div>
      </header>
      <MobileSheet open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <NavItems onNavigate={() => setMobileOpen(false)} />
      </MobileSheet>
      <div className="mx-auto max-w-5xl px-4 pt-4">
        <Crumbs />
      </div>
      <main className={content}>
        <Outlet />
      </main>
    </div>
  );
}

// ---------- Variant C: inset content panel, account at the sidebar's foot ----------

function VariantC() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="flex min-h-svh bg-sidebar">
      <aside
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 flex-col gap-4 p-3 transition-[width] md:flex",
          collapsed ? "w-15" : "w-60",
        )}
      >
        <div className="flex h-9 items-center px-2">
          <Brand compact={collapsed} />
        </div>
        <NavItems collapsed={collapsed} />
        <div className="flex-1" />
        <SidebarAccount collapsed={collapsed} />
      </aside>
      <MobileSheet open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <NavItems onNavigate={() => setMobileOpen(false)} />
        <div className="flex-1" />
        <SidebarAccount />
      </MobileSheet>
      <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2">
        <div className="flex flex-1 flex-col bg-background md:rounded-xl md:border md:shadow-sm">
          <header className="flex h-14 items-center gap-2 border-b px-4">
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar"
            >
              <PanelLeftIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <PanelLeftIcon />
            </Button>
            <Crumbs />
            <div className="flex-1" />
            <Actions account={collapsed} />
          </header>
          <main className={content}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
