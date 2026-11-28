import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { LeafIcon } from "lucide-react";
import { Link } from "react-router";
import { ThemeToggle } from "./theme-toggle";

/** Header for the Meal pages: "Mealcomplete > All Meals", plus the Meal's name when given. */
export function PageHeader({ mealName }: { mealName?: string }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 p-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink
              render={<Link to="/" />}
              className="flex items-center gap-2 font-medium text-brand hover:text-brand"
            >
              <LeafIcon className="size-5" />
              Mealcomplete
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            {mealName === undefined ? (
              <BreadcrumbPage>All Meals</BreadcrumbPage>
            ) : (
              <BreadcrumbLink render={<Link to="/meals" />}>All Meals</BreadcrumbLink>
            )}
          </BreadcrumbItem>
          {mealName !== undefined && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{mealName}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      <ThemeToggle />
    </header>
  );
}
