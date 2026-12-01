import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { LeafIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { AccountControl } from "~/modules/auth";
import { ThemeToggle } from "~/modules/theme";

export function MealsLayout({ mealName, children }: { mealName?: string; children: ReactNode }) {
  return (
    <div className="min-h-svh bg-muted/40">
      <PageHeader mealName={mealName} />
      <main className="mx-auto max-w-5xl p-4 pb-12">{children}</main>
    </div>
  );
}

function PageHeader({ mealName }: { mealName?: string }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 p-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />} className="flex items-center gap-2">
              <LeafIcon className="size-5 text-brand" />
              Mealcomplete
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          {mealName === undefined ? (
            <BreadcrumbItem>
              <BreadcrumbPage>All Meals</BreadcrumbPage>
            </BreadcrumbItem>
          ) : (
            <>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link to="/meals" />}>All Meals</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{mealName}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <AccountControl />
      </div>
    </header>
  );
}
