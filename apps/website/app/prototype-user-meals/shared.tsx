// PROTOTYPE (#24): small pieces shared by the variants. Layout deliberately is NOT shared.
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { GlobeIcon, LeafIcon, LockIcon, ShieldIcon, UserIcon, XIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ThemeToggle } from "~/modules/theme";
import {
  creatorLabel,
  isOwner,
  type ProtoMeal,
  type ProtoStore,
  type Viewer,
  type Visibility,
} from "./store";

export const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

export function TopBar({
  viewer,
  signIn,
  children,
}: {
  viewer: Viewer;
  signIn: () => void;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 p-4">
      <div className="flex items-center gap-2 text-sm">
        <Link to="/" className="flex items-center gap-2 font-medium">
          <LeafIcon className="size-5 text-brand" />
          Mealcomplete
        </Link>
        {children}
      </div>
      <div className="flex items-center gap-2">
        <AccountChip viewer={viewer} signIn={signIn} />
        <ThemeToggle />
      </div>
    </header>
  );
}

export function AccountChip({ viewer, signIn }: { viewer: Viewer; signIn: () => void }) {
  if (viewer.kind === "visitor") {
    return (
      <Button size="sm" variant="outline" onClick={signIn}>
        Sign in
      </Button>
    );
  }
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-sm ring-1 ring-foreground/10">
      <UserIcon className="size-3.5" />
      {viewer.username}
      {viewer.isAdmin && (
        <Badge variant="outline" className="ml-1">
          <ShieldIcon />
          Admin
        </Badge>
      )}
    </span>
  );
}

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  return visibility === "private" ? (
    <Badge variant="secondary">
      <LockIcon />
      Private
    </Badge>
  ) : (
    <Badge variant="outline">
      <GlobeIcon />
      Public
    </Badge>
  );
}

export function ByLine({ meal, viewer }: { meal: ProtoMeal; viewer: Viewer }) {
  return (
    <span className="text-xs text-muted-foreground">
      by{" "}
      {isOwner(meal, viewer) ? (
        <strong className="text-foreground">you</strong>
      ) : (
        creatorLabel(meal)
      )}
    </span>
  );
}

export function Notice({ store }: { store: ProtoStore }) {
  if (!store.notice) return null;
  return (
    <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-brand/10 px-4 py-2 text-sm">
      {store.notice}
      <button type="button" onClick={store.clearNotice} aria-label="Dismiss">
        <XIcon className="size-4" />
      </button>
    </div>
  );
}

/** Deletes are permanent (#25), so every variant asks first. */
export function DeleteButton({
  meal,
  onDelete,
  label = "Delete",
  size = "sm",
}: {
  meal: ProtoMeal;
  onDelete: () => void;
  label?: string;
  size?: "sm" | "default";
}) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <Button size={size} variant="destructive" onClick={() => setConfirming(true)}>
        {label}
      </Button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2 rounded-xl bg-destructive/10 px-3 py-1.5 text-sm">
      Delete "{meal.name}" for good? There's no undo.
      <Button size="xs" variant="destructive" onClick={onDelete}>
        Yes, delete
      </Button>
      <Button size="xs" variant="ghost" onClick={() => setConfirming(false)}>
        Cancel
      </Button>
    </span>
  );
}

export function MealBody({ meal }: { meal: ProtoMeal }) {
  return (
    <div className="grid gap-4 md:grid-cols-[18rem_1fr] md:items-start">
      <Card>
        <CardContent>
          <h2 className="font-heading font-medium">Ingredients</h2>
          <ul className="mt-3 flex list-disc flex-col gap-1 pl-5 text-sm">
            {meal.ingredients.map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
      {meal.steps.length > 0 ? (
        <ol className="flex flex-col gap-3">
          {meal.steps.map((text, index) => (
            <li key={index}>
              <Card size="sm">
                <CardContent className="flex gap-4">
                  <Badge variant="secondary" className="size-9 tabular-nums">
                    {index + 1}
                  </Badge>
                  <span className="pt-1.5 leading-relaxed">{text}</span>
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
          This Meal doesn't have a Recipe yet.
        </p>
      )}
    </div>
  );
}

/** Rule 5 of the prototype skill: always show the full state. */
export function StatePanel({ store, viewer }: { store: ProtoStore; viewer: Viewer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-4 left-4 z-50 max-w-md rounded-2xl bg-foreground text-xs text-background shadow-lg">
      <button type="button" className="px-3 py-2 font-mono" onClick={() => setOpen(!open)}>
        {open ? "▾" : "▸"} state: {store.meals.length} Meals, {store.visible.length} visible to{" "}
        {viewer.kind === "visitor" ? "visitor" : viewer.username}
      </button>
      {open && (
        <table className="mx-3 mb-3 font-mono">
          <tbody>
            {store.meals.map((m) => (
              <tr key={m.id} className={store.visible.includes(m) ? "" : "opacity-40"}>
                <td className="pr-2">{m.id}</td>
                <td className="pr-2">{m.name}</td>
                <td className="pr-2">{m.createdBy ?? "(built-in)"}</td>
                <td>{m.visibility}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
