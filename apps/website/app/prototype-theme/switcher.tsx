// PROTOTYPE (throwaway, issue #11): floating bar to cycle `?variant=` with the buttons or ← / →.
import { useEffect } from "react";
import { Link, useNavigate } from "react-router";

export function PrototypeSwitcher({
  variants,
  current,
  label,
}: {
  variants: string[];
  current: string;
  label: string;
}) {
  const navigate = useNavigate();
  const index = variants.indexOf(current);
  // Real links, so the arrows still work (as full page loads) if the page never hydrated.
  const href = (step: number) =>
    `?variant=${variants[(index + step + variants.length) % variants.length]}`;
  const go = (step: number) =>
    void navigate(href(step), { replace: true, preventScrollReset: true });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!import.meta.env.DEV) return null;
  const btn: React.CSSProperties = {
    background: "transparent",
    color: "inherit",
    textDecoration: "none",
    fontSize: 18,
    cursor: "pointer",
    padding: "0 6px",
  };
  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "8px 14px",
        borderRadius: 999,
        background: "#ff00aa",
        color: "#fff",
        font: "600 13px/1.3 ui-monospace, monospace",
        boxShadow: "0 6px 24px rgb(0 0 0 / 0.35)",
        whiteSpace: "nowrap",
      }}
    >
      <Link to={href(-1)} replace preventScrollReset style={btn} aria-label="Previous variant">
        ←
      </Link>
      <span>
        {current.toUpperCase()} ({label})
      </span>
      <Link to={href(1)} replace preventScrollReset style={btn} aria-label="Next variant">
        →
      </Link>
    </div>
  );
}
