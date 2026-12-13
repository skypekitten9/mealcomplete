import { ShieldIcon } from "lucide-react";
import type { ReactNode } from "react";

export function AdminNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-warning-foreground/30 bg-warning p-3 text-sm text-warning-foreground"
    >
      <ShieldIcon className="size-4 shrink-0" />
      {children}
    </div>
  );
}
