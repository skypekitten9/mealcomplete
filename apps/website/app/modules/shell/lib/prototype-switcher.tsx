// PROTOTYPE — throwaway. Floating bar that cycles ?shell= and ?settings= variants.
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";

export type Variants = Record<string, string>;

export const shellVariants: Variants = {
  A: "Sidebar + top bar",
  B: "Top nav, no sidebar",
  C: "Inset panel, account in sidebar",
};

export const settingsVariants: Variants = {
  A: "Stacked section cards",
  B: "Two-column rows",
  C: "Settings sub-nav",
};

export function useVariant(param: string, variants: Variants) {
  const [searchParams] = useSearchParams();
  const value = searchParams.get(param) ?? "A";
  return value in variants ? value : "A";
}

function useCycle(param: string, variants: Variants) {
  const current = useVariant(param, variants);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const keys = Object.keys(variants);
  return {
    current,
    go(step: number) {
      const next = keys[(keys.indexOf(current) + step + keys.length) % keys.length]!;
      const params = new URLSearchParams(searchParams);
      params.set(param, next);
      void navigate(`${location.pathname}?${params}`, { replace: true, preventScrollReset: true });
    },
  };
}

function Row({ label, param, variants }: { label: string; param: string; variants: Variants }) {
  const { current, go } = useCycle(param, variants);
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 whitespace-nowrap text-xs uppercase tracking-wide text-white/60">
        {label}
      </span>
      <button className="rounded-full p-1 hover:bg-white/20" onClick={() => go(-1)}>
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="min-w-56 text-center font-mono text-sm">
        {current} ({variants[current]})
      </span>
      <button className="rounded-full p-1 hover:bg-white/20" onClick={() => go(1)}>
        <ChevronRightIcon className="size-4" />
      </button>
    </div>
  );
}

export function PrototypeSwitcher() {
  const location = useLocation();
  const shell = useCycle("shell", shellVariants);
  const onSettings = location.pathname === "/settings";

  // Keep the chosen variants when in-app links drop the search params.
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    let changed = false;
    for (const key of ["shell", "settings"]) {
      const value = params.get(key);
      if (value) sessionStorage.setItem(`prototype-${key}`, value);
      else {
        const stored = sessionStorage.getItem(`prototype-${key}`);
        if (stored) {
          params.set(key, stored);
          changed = true;
        }
      }
    }
    if (changed) void navigate(`${location.pathname}?${params}`, { replace: true });
  }, [location.pathname, searchParams, navigate]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      if (event.key === "ArrowLeft") shell.go(-1);
      if (event.key === "ArrowRight") shell.go(1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 flex-col gap-1 rounded-2xl bg-black/90 px-4 py-2 text-white shadow-2xl ring-2 ring-fuchsia-500">
      <Row label="Shell ←→" param="shell" variants={shellVariants} />
      {onSettings && <Row label="Settings" param="settings" variants={settingsVariants} />}
    </div>
  );
}
