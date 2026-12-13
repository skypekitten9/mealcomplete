import type { ReactNode } from "react";

// PROTOTYPE — the Shell layout route now owns the header; this is a pass-through.
export function MealsLayout({ children }: { mealName?: string; children: ReactNode }) {
  return <>{children}</>;
}
