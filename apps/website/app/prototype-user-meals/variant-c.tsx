// PROTOTYPE (#24) variant C, "Table and wizard": one dense table of every Meal you can see, with
// filter chips and your own rows marked; actions live in a ⋯ menu that keeps Admin actions in a
// separate group; creating and editing walk through a four-step wizard.
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { cn } from "@workspace/ui/lib/utils";
import {
  ArrowLeftIcon,
  GlobeIcon,
  LockIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  ShieldIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { ByLine, inputClass, MealBody, Notice, TopBar, VisibilityBadge } from "./shared";
import {
  actsAsAdmin,
  canChangeVisibility,
  canEdit,
  creatorLabel,
  emptyDraft,
  isOwner,
  type Draft,
  type ProtoMeal,
  type VariantProps,
} from "./store";

const FILTERS = ["all", "mine", "private", "public"] as const;
type Filter = (typeof FILTERS)[number];

export function VariantC(props: VariantProps) {
  const { store, viewer, screen, go, signIn } = props;
  const meal =
    screen.kind === "meal" || screen.kind === "edit"
      ? store.visible.find((m) => m.id === screen.id)
      : undefined;

  return (
    <div className="min-h-svh bg-muted/40">
      <TopBar viewer={viewer} signIn={signIn} />
      <main className="mx-auto max-w-5xl p-4 pb-24">
        <Notice store={store} />
        {screen.kind === "list" && <Table {...props} />}
        {screen.kind === "meal" && meal && <MealView {...props} meal={meal} />}
        {screen.kind === "edit" && meal && canEdit(meal, viewer) && (
          <Wizard
            initial={meal}
            heading={
              actsAsAdmin(meal, viewer)
                ? `Admin: editing ${creatorLabel(meal)}'s Meal`
                : `Edit ${meal.name}`
            }
            username={viewer.kind === "user" ? viewer.username : ""}
            hideVisibility={!isOwner(meal, viewer)}
            onSave={(draft) => {
              store.update(meal.id, draft);
              go({ kind: "meal", id: meal.id });
            }}
            onCancel={() => go({ kind: "meal", id: meal.id })}
            editing
          />
        )}
        {screen.kind === "new" && viewer.kind === "user" && (
          <Wizard
            initial={emptyDraft()}
            heading="New Meal"
            username={viewer.username}
            onSave={(draft) => {
              const id = store.create(draft);
              if (id !== null) go({ kind: "meal", id });
            }}
            onCancel={() => go({ kind: "list" })}
          />
        )}
      </main>
    </div>
  );
}

function Table({ store, viewer, screen, go, signIn }: VariantProps) {
  const filter = (screen.kind === "list" && (screen.tab as Filter)) || "all";
  const signedIn = viewer.kind === "user";
  const rows = store.visible.filter((m) => {
    if (filter === "mine") return isOwner(m, viewer);
    if (filter === "private") return m.visibility === "private";
    if (filter === "public") return m.visibility === "public";
    return true;
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-3xl font-semibold">Meals</h1>
        {signedIn ? (
          <Button onClick={() => go({ kind: "new" })}>
            <PlusIcon data-icon="inline-start" />
            New Meal
          </Button>
        ) : (
          <Button variant="outline" onClick={signIn}>
            Sign in to add Meals
          </Button>
        )}
      </div>
      {signedIn && (
        <div className="mt-4 flex gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => go({ kind: "list", tab: f })}
              className={cn(
                "rounded-full px-3 py-1 text-sm ring-1 ring-foreground/10",
                filter === f ? "bg-foreground text-background" : "bg-card",
              )}
            >
              {{ all: "All", mine: "Mine", private: "Private", public: "Public" }[f]}
            </button>
          ))}
        </div>
      )}
      <div className="mt-4 overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2 font-medium">Meal</th>
              <th className="px-4 py-2 font-medium">By</th>
              {signedIn && <th className="px-4 py-2 font-medium">Visibility</th>}
              <th className="px-4 py-2 text-right font-medium">Ingredients · Steps</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr
                key={m.id}
                onClick={() => go({ kind: "meal", id: m.id })}
                className={cn(
                  "cursor-pointer border-t hover:bg-muted/50",
                  // Your own rows get a brand-coloured edge.
                  isOwner(m, viewer) && "shadow-[inset_3px_0_0_var(--color-brand)]",
                )}
              >
                <td className="px-4 py-2.5 font-medium">{m.name}</td>
                <td className="px-4 py-2.5">
                  <ByLine meal={m} viewer={viewer} />
                </td>
                {signedIn && (
                  <td className="px-4 py-2.5">
                    <VisibilityBadge visibility={m.visibility} />
                  </td>
                )}
                <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">
                  {m.ingredients.length} · {m.steps.length}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  Nothing here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function MealView({ store, viewer, go, meal }: VariantProps & { meal: ProtoMeal }) {
  const owner = isOwner(meal, viewer);
  const admin = actsAsAdmin(meal, viewer);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => go({ kind: "list" })}>
        <ArrowLeftIcon data-icon="inline-start" />
        All Meals
      </Button>
      <div className="mt-2 mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
          {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
          <div className="mt-2 flex items-center gap-2">
            <ByLine meal={meal} viewer={viewer} />
            {owner && <VisibilityBadge visibility={meal.visibility} />}
          </div>
        </div>
        {(owner || admin) && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="outline" size="icon" aria-label="Actions" />}
            >
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                {admin && (
                  <DropdownMenuLabel className="flex items-center gap-1.5">
                    <ShieldIcon className="size-3.5 text-amber-600" />
                    Admin actions
                  </DropdownMenuLabel>
                )}
                <DropdownMenuItem onClick={() => go({ kind: "edit", id: meal.id })}>
                  <PencilIcon />
                  Edit
                </DropdownMenuItem>
                {canChangeVisibility(meal, viewer) &&
                  (meal.visibility === "public" ? (
                    <DropdownMenuItem
                      onClick={() => {
                        store.setVisibility(meal.id, "private");
                        if (!owner) go({ kind: "list" });
                      }}
                    >
                      <LockIcon />
                      Make private
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => store.setVisibility(meal.id, "public")}>
                      <GlobeIcon />
                      Make public
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2Icon />
                {admin ? "Remove Meal" : "Delete Meal"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {confirmDelete && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-destructive/10 p-3 text-sm">
          <span>
            {admin
              ? `Remove ${creatorLabel(meal)}'s "${meal.name}" for everyone? They won't be told, and there's no undo.`
              : `Delete "${meal.name}" permanently? There's no undo.`}
          </span>
          <span className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                store.remove(meal.id);
                go({ kind: "list" });
              }}
            >
              {admin ? "Remove" : "Delete"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </span>
        </div>
      )}
      <MealBody meal={meal} />
    </>
  );
}

const WIZARD_STEPS = ["Name", "Ingredients", "Recipe", "Who can see it"] as const;

function Wizard({
  initial,
  heading,
  username,
  onSave,
  onCancel,
  hideVisibility,
  editing,
}: {
  initial: Draft;
  heading: string;
  username: string;
  onSave: (draft: Draft) => void;
  onCancel: () => void;
  hideVisibility?: boolean;
  editing?: boolean;
}) {
  const steps = hideVisibility ? WIZARD_STEPS.slice(0, 3) : WIZARD_STEPS;
  const [at, setAt] = useState(0);
  const [draft, setDraft] = useState<Draft>({
    ...initial,
    ingredients: initial.ingredients.length ? initial.ingredients : [""],
  });
  const ingredients = draft.ingredients.map((i) => i.trim()).filter(Boolean);
  const valid = [draft.name.trim() !== "", ingredients.length > 0, true, true];
  const last = at === steps.length - 1;

  function save() {
    onSave({
      ...draft,
      name: draft.name.trim(),
      ingredients,
      steps: draft.steps.map((s) => s.trim()).filter(Boolean),
    });
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-heading text-2xl font-semibold">{heading}</h1>
      <ol className="mt-4 flex gap-2">
        {steps.map((label, index) => (
          <li key={label} className="flex-1">
            <button
              type="button"
              // While editing you can jump to any step; while creating, only back.
              disabled={!editing && index > at}
              onClick={() => setAt(index)}
              className={cn(
                "w-full border-t-4 pt-2 text-left text-xs",
                index <= at ? "border-brand" : "border-muted text-muted-foreground",
              )}
            >
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-6 min-h-64 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        {at === 0 && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              What's it called?
              <input
                className={inputClass}
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                autoFocus
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Short description{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
              <input
                className={inputClass}
                value={draft.description ?? ""}
                onChange={(e) => setDraft({ ...draft, description: e.target.value || null })}
              />
            </label>
          </div>
        )}
        {at === 1 && (
          <LineEditor
            label="What goes into it?"
            rows={draft.ingredients}
            onChange={(rows) => setDraft({ ...draft, ingredients: rows })}
            placeholder="200 g spaghetti"
          />
        )}
        {at === 2 && (
          <LineEditor
            label="How do you make it? (optional: skip for no Recipe)"
            rows={draft.steps}
            onChange={(rows) => setDraft({ ...draft, steps: rows })}
            placeholder="Boil the pasta."
            numbered
          />
        )}
        {at === 3 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium">Who can see it?</p>
            {(["private", "public"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setDraft({ ...draft, visibility: v })}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4 text-left",
                  draft.visibility === v && "border-brand bg-brand/5",
                )}
              >
                {v === "private" ? (
                  <LockIcon className="size-5" />
                ) : (
                  <GlobeIcon className="size-5" />
                )}
                <span>
                  <span className="font-medium">
                    {v === "private" ? "Keep it private" : "Publish it"}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {v === "private"
                      ? "Only you can see it. You can publish it later."
                      : `Everyone can see it, as “by ${username}”. You can make it private again.`}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <Button variant="ghost" onClick={at === 0 ? onCancel : () => setAt(at - 1)}>
          {at === 0 ? "Cancel" : "Back"}
        </Button>
        <div className="flex gap-2">
          {editing && !last && (
            <Button variant="outline" disabled={!valid[0] || !valid[1]} onClick={save}>
              Save now
            </Button>
          )}
          <Button disabled={!valid[at]} onClick={() => (last ? save() : setAt(at + 1))}>
            {last ? (editing ? "Save" : "Create Meal") : "Next"}
          </Button>
        </div>
      </div>
      {draft.ingredients.length > 0 && at > 1 && (
        <div className="mt-6 flex flex-wrap gap-1">
          {ingredients.map((i, index) => (
            <Badge key={index} variant="secondary">
              {i}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

function LineEditor({
  label,
  rows,
  onChange,
  placeholder,
  numbered,
}: {
  label: string;
  rows: string[];
  onChange: (rows: string[]) => void;
  placeholder: string;
  numbered?: boolean;
}) {
  const shown = rows.length ? rows : [""];
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{label}</p>
      {shown.map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <span className="w-5 text-right text-xs text-muted-foreground tabular-nums">
            {numbered ? `${index + 1}.` : "•"}
          </span>
          <input
            className={inputClass}
            value={row}
            placeholder={index === 0 ? placeholder : ""}
            onChange={(e) => onChange(shown.map((r, i) => (i === index ? e.target.value : r)))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const next = [...shown];
                next.splice(index + 1, 0, "");
                onChange(next);
              }
              if (e.key === "Backspace" && row === "" && shown.length > 1) {
                e.preventDefault();
                onChange(shown.filter((_, i) => i !== index));
              }
            }}
          />
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        Enter adds a line, Backspace on an empty line removes it.
      </p>
    </div>
  );
}
