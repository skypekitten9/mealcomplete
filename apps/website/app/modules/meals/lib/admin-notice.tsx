import { ShieldIcon } from "lucide-react";
import type { ReactNode } from "react";

export function AdminNotice({ children }: { children: ReactNode }) {
  return (
    <div
      role="note"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-50"
    >
      <ShieldIcon className="size-4 shrink-0" />
      {children}
    </div>
  );
}
