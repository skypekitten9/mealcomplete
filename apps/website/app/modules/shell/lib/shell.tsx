import { Badge } from "@workspace/ui/components/badge";
import { Separator } from "@workspace/ui/components/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { CalendarDaysIcon, LeafIcon, UtensilsIcon } from "lucide-react";
import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { AccountMenu } from "~/modules/auth";
import { CelebrateButton } from "~/modules/celebrate";
import { ThemeToggle } from "~/modules/theme";
import { Breadcrumbs } from "./breadcrumbs";

export function Shell({ sidebarOpen }: { sidebarOpen: boolean }) {
  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <AppSidebar />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur">
          <SidebarTrigger />
          <Separator
            orientation="vertical"
            className="data-vertical:h-4 data-vertical:self-center"
          />
          <Breadcrumbs />
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <CelebrateButton />
            <ThemeToggle />
          </div>
        </header>
        <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-24">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

function AppSidebar() {
  const { setOpenMobile, state, isMobile } = useSidebar();
  const { key, pathname } = useLocation();
  const inMeals = pathname === "/meals" || pathname.startsWith("/meals/");

  useEffect(() => {
    setOpenMobile(false);
  }, [key, setOpenMobile]);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Mealcomplete"
              className="font-medium text-brand hover:text-brand"
              render={<Link to="/meals" />}
            >
              <LeafIcon />
              <span>Mealcomplete</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Meals"
                  isActive={inMeals}
                  aria-current={inMeals ? "page" : undefined}
                  render={<Link to="/meals" />}
                >
                  <UtensilsIcon />
                  <span>Meals</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Meal Plans (soon)"
                  aria-disabled="true"
                  className="aria-disabled:pointer-events-auto aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent aria-disabled:active:bg-transparent"
                >
                  <CalendarDaysIcon />
                  <span>Meal Plans</span>
                  <Badge variant="outline" className="ml-auto group-data-[collapsible=icon]:hidden">
                    Soon
                  </Badge>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="items-start overflow-hidden">
        <AccountMenu collapsed={state === "collapsed" && !isMobile} />
      </SidebarFooter>
    </Sidebar>
  );
}
