// PROTOTYPE — shared page header: title, optional description, optional actions.
import { cn } from "@workspace/ui/lib/utils";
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
    <div data-slot="page-header" className={cn("mb-6 flex flex-col gap-1", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-heading text-3xl font-semibold">{title}</h1>
        {actions && <div className="flex flex-wrap justify-end gap-2">{actions}</div>}
      </div>
      {description && <p className="text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}

export { PageHeader };
