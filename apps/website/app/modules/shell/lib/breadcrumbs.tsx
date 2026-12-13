import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb";
import { cn } from "@workspace/ui/lib/utils";
import { Fragment } from "react";
import { Link, useMatches } from "react-router";

export interface Crumb {
  label: string;
  to?: string;
}

interface BreadcrumbHandle {
  breadcrumbs: (data: unknown) => Crumb[];
}

export function breadcrumbs<Data>(trail: (data: Data) => Crumb[]) {
  return { breadcrumbs: trail as (data: unknown) => Crumb[] } satisfies BreadcrumbHandle;
}

function hasBreadcrumbs(handle: unknown): handle is BreadcrumbHandle {
  return typeof handle === "object" && handle !== null && "breadcrumbs" in handle;
}

function useCrumbs() {
  const match = useMatches().findLast((candidate) => hasBreadcrumbs(candidate.handle));
  if (!match || !hasBreadcrumbs(match.handle)) return [];
  return match.handle.breadcrumbs(match.loaderData);
}

export function Breadcrumbs() {
  const crumbs = useCrumbs();
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={index}>
              {index > 0 && <BreadcrumbSeparator className="hidden sm:block" />}
              <BreadcrumbItem className={cn("min-w-0", !last && "hidden sm:inline-flex")}>
                {last || crumb.to === undefined ? (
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
