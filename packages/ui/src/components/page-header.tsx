import { cn } from "cn";
import type { ReactNode } from "react";

function PageHeader({
  title,
  description,
  actions,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <header data-slot="page-header" className={cn("mb-6 flex flex-col gap-1", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-heading text-3xl font-semibold">{title}</h1>
        {actions && (
          <div data-slot="page-header-actions" className="flex flex-wrap justify-end gap-2">
            {actions}
          </div>
        )}
      </div>
      {description && (
        <p data-slot="page-header-description" className="text-muted-foreground">
          {description}
        </p>
      )}
      {children}
    </header>
  );
}

export { PageHeader };
