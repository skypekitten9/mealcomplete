// PROTOTYPE (#24) variant A, "Tabs and pages": today's card grid gains All / My Meals tabs; the
// Meal page gets an owner toolbar or an Admin banner; creating and editing is a full-page form
// with one input per Ingredient and per Step.
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { cn } from "@workspace/ui/lib/utils";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  GlobeIcon,
  LockIcon,
  PencilIcon,
  PlusIcon,
  ShieldIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import {
  ByLine,
  DeleteButton,
  inputClass,
  MealBody,
  Notice,
  TopBar,
  VisibilityBadge,
} from "./shared";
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
  type Visibility,
} from "./store";

export function VariantA(props: VariantProps) {
  const { store, viewer, screen, go, signIn } = props;
  const meal =
    screen.kind === "meal" || screen.kind === "edit"
      ? store.visible.find((m) => m.id === screen.id)
      : undefined;

  return (
    <div className="min-h-svh bg-muted/40">
      <TopBar viewer={viewer} signIn={signIn}>
        <span className="text-muted-foreground">/</span>
        <button type="button" onClick={() => go({ kind: "list" })} className="hover:underline">
          All Meals
        </button>
        {meal && (
          <>
            <span className="text-muted-foreground">/</span>
            <span>{meal.name}</span>
          </>
        )}
      </TopBar>
      <main className="mx-auto max-w-5xl p-4 pb-24">
        <Notice store={store} />
        {screen.kind === "list" && <ListPage {...props} />}
        {screen.kind === "meal" && meal && <MealPage {...props} meal={meal} />}
        {screen.kind === "edit" && meal && canEdit(meal, viewer) && (
          <EditorPage
            {...props}
            initial={meal}
            meal={meal}
            onSave={(draft) => {
              store.update(meal.id, draft);
              go({ kind: "meal", id: meal.id });
            }}
            onCancel={() => go({ kind: "meal", id: meal.id })}
          />
        )}
        {screen.kind === "new" && viewer.kind === "user" && (
          <EditorPage
            {...props}
            initial={emptyDraft()}
            onSave={(draft) => {
              const id = store.create(draft);
              if (id !== null) go({ kind: "meal", id });
            }}
            onCancel={() => go({ kind: "list", tab: "mine" })}
          />
        )}
        {(screen.kind === "meal" || screen.kind === "edit") && !meal && (
          <p className="text-muted-foreground">
            This Meal doesn't exist or you can't see it.{" "}
            <Button variant="link" onClick={() => go({ kind: "list" })}>
              Back to all Meals
            </Button>
          </p>
        )}
      </main>
    </div>
  );
}

function ListPage({ store, viewer, screen, go, signIn }: VariantProps) {
  const tab = screen.kind === "list" && screen.tab === "mine" ? "mine" : "all";
  const mine = store.visible.filter((m) => isOwner(m, viewer));
  const shown = tab === "mine" ? mine : store.visible.filter((m) => m.visibility === "public");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-heading text-3xl font-semibold">Meals</h1>
        {viewer.kind === "user" ? (
          <Button onClick={() => go({ kind: "new" })}>
            <PlusIcon data-icon="inline-start" />
            New Meal
          </Button>
        ) : (
          <Button variant="outline" onClick={signIn}>
            Sign in to create your own Meals
          </Button>
        )}
      </div>

      {viewer.kind === "user" && (
        <div className="mt-6 flex gap-1 border-b">
          {(
            [
              ["all", "All public Meals"],
              ["mine", `My Meals (${mine.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => go({ kind: "list", tab: key })}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm",
                tab === key
                  ? "border-brand font-medium"
                  : "border-transparent text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {tab === "mine" && mine.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">You haven't created any Meals yet.</p>
          <Button className="mt-4" onClick={() => go({ kind: "new" })}>
            Create your first Meal
          </Button>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((meal) => (
            <li key={meal.id}>
              <button
                type="button"
                onClick={() => go({ kind: "meal", id: meal.id })}
                className="block h-full w-full rounded-2xl text-left transition-shadow hover:ring-2 hover:ring-foreground/15"
              >
                <Card className="h-full">
                  <CardHeader>
                    <CardTitle className="text-lg">{meal.name}</CardTitle>
                    {meal.description && (
                      <CardDescription className="line-clamp-2">{meal.description}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="mt-auto flex items-center justify-between gap-2">
                    <ByLine meal={meal} viewer={viewer} />
                    {/* On "All" only your own get a marker; on "My Meals" every card shows its visibility. */}
                    {(tab === "mine" || isOwner(meal, viewer)) && (
                      <VisibilityBadge visibility={meal.visibility} />
                    )}
                  </CardContent>
                </Card>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function MealPage({ store, viewer, go, meal }: VariantProps & { meal: ProtoMeal }) {
  const owner = isOwner(meal, viewer);
  const admin = actsAsAdmin(meal, viewer);

  return (
    <>
      {admin && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <span className="flex items-center gap-2">
            <ShieldIcon className="size-4 text-amber-600" />
            {meal.createdBy === null
              ? "Admin: this is a Built-in Meal."
              : `Admin: this Meal belongs to ${meal.createdBy}. They won't be notified.`}
          </span>
          <span className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => go({ kind: "edit", id: meal.id })}>
              <PencilIcon data-icon="inline-start" />
              Edit
            </Button>
            {canChangeVisibility(meal, viewer) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  store.setVisibility(meal.id, "private");
                  go({ kind: "list" });
                }}
              >
                <LockIcon data-icon="inline-start" />
                Make private
              </Button>
            )}
            <DeleteButton
              meal={meal}
              label="Remove"
              onDelete={() => {
                store.remove(meal.id);
                go({ kind: "list" });
              }}
            />
          </span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
          {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
          <div className="mt-2 flex items-center gap-2">
            <ByLine meal={meal} viewer={viewer} />
            {owner && <VisibilityBadge visibility={meal.visibility} />}
          </div>
        </div>
        {owner && (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => go({ kind: "edit", id: meal.id })}>
              <PencilIcon data-icon="inline-start" />
              Edit
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                store.setVisibility(meal.id, meal.visibility === "private" ? "public" : "private")
              }
            >
              {meal.visibility === "private" ? (
                <>
                  <GlobeIcon data-icon="inline-start" />
                  Make public
                </>
              ) : (
                <>
                  <LockIcon data-icon="inline-start" />
                  Make private
                </>
              )}
            </Button>
            <DeleteButton
              meal={meal}
              onDelete={() => {
                store.remove(meal.id);
                go({ kind: "list", tab: "mine" });
              }}
            />
          </div>
        )}
      </div>
      <MealBody meal={meal} />
    </>
  );
}

function EditorPage({
  viewer,
  initial,
  meal,
  onSave,
  onCancel,
}: VariantProps & {
  initial: Draft;
  meal?: ProtoMeal;
  onSave: (draft: Draft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const admin = meal !== undefined && actsAsAdmin(meal, viewer);
  const canSave = draft.name.trim() !== "" && draft.ingredients.some((i) => i.trim() !== "");

  function clean(d: Draft): Draft {
    return {
      ...d,
      name: d.name.trim(),
      ingredients: d.ingredients.map((i) => i.trim()).filter(Boolean),
      steps: d.steps.map((s) => s.trim()).filter(Boolean),
    };
  }

  return (
    <form
      className="mx-auto flex max-w-2xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) onSave(clean(draft));
      }}
    >
      <h1 className="font-heading text-3xl font-semibold">
        {meal ? `Edit ${meal.name}` : "New Meal"}
      </h1>
      {admin && (
        <p className="flex items-center gap-2 rounded-xl bg-amber-500/10 p-3 text-sm">
          <ShieldIcon className="size-4 text-amber-600" />
          You're editing {creatorLabel(meal)}'s Meal as an Admin.
        </p>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Name
        <input
          className={inputClass}
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          placeholder="e.g. Red lentil soup"
          autoFocus
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Description <span className="font-normal text-muted-foreground">(optional)</span>
        <input
          className={inputClass}
          value={draft.description ?? ""}
          onChange={(e) => setDraft({ ...draft, description: e.target.value || null })}
        />
      </label>

      <RowList
        title="Ingredients"
        hint="One per line, like “200 g spaghetti”."
        rows={draft.ingredients}
        onChange={(ingredients) => setDraft({ ...draft, ingredients })}
        addLabel="Add Ingredient"
      />
      <RowList
        title="Recipe"
        hint="Optional. Add Steps in order; a Meal without Steps has no Recipe."
        rows={draft.steps}
        onChange={(steps) => setDraft({ ...draft, steps })}
        addLabel="Add Step"
        numbered
      />

      {!admin && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">Who can see it?</legend>
          {(
            [
              ["private", LockIcon, "Private", "Only you."],
              [
                "public",
                GlobeIcon,
                "Public",
                `Everyone, shown as “by ${viewer.kind === "user" ? viewer.username : ""}”.`,
              ],
            ] as const
          ).map(([value, Icon, label, help]) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-3",
                draft.visibility === value && "border-brand bg-brand/5",
              )}
            >
              <input
                type="radio"
                name="visibility"
                className="mt-1"
                checked={draft.visibility === value}
                onChange={() => setDraft({ ...draft, visibility: value as Visibility })}
              />
              <Icon className="mt-0.5 size-4" />
              <span>
                <span className="font-medium">{label}</span>
                <span className="block text-sm text-muted-foreground">{help}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={!canSave}>
          {meal ? "Save changes" : "Create Meal"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {!canSave && (
        <p className="-mt-4 text-xs text-muted-foreground">
          A Meal needs a name and at least one Ingredient.
        </p>
      )}
    </form>
  );
}

function RowList({
  title,
  hint,
  rows,
  onChange,
  addLabel,
  numbered,
}: {
  title: string;
  hint: string;
  rows: string[];
  onChange: (rows: string[]) => void;
  addLabel: string;
  numbered?: boolean;
}) {
  function set(index: number, value: string) {
    onChange(rows.map((r, i) => (i === index ? value : r)));
  }
  function move(index: number, delta: number) {
    const next = [...rows];
    const [row] = next.splice(index, 1);
    next.splice(index + delta, 0, row);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      {rows.map((row, index) => (
        <div key={index} className="flex items-start gap-2">
          {numbered && (
            <Badge variant="secondary" className="mt-1.5 size-7 tabular-nums">
              {index + 1}
            </Badge>
          )}
          {numbered ? (
            <textarea
              className={cn(inputClass, "min-h-16")}
              value={row}
              onChange={(e) => set(index, e.target.value)}
            />
          ) : (
            <input
              className={inputClass}
              value={row}
              onChange={(e) => set(index, e.target.value)}
              onKeyDown={(e) => {
                // Enter adds the next row, so a list can be typed without the mouse.
                if (e.key === "Enter") {
                  e.preventDefault();
                  const next = [...rows];
                  next.splice(index + 1, 0, "");
                  onChange(next);
                }
              }}
            />
          )}
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={index === 0}
            onClick={() => move(index, -1)}
            aria-label="Move up"
          >
            <ArrowUpIcon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={index === rows.length - 1}
            onClick={() => move(index, 1)}
            aria-label="Move down"
          >
            <ArrowDownIcon />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
            aria-label="Remove"
          >
            <XIcon />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => onChange([...rows, ""])}
      >
        <PlusIcon data-icon="inline-start" />
        {addLabel}
      </Button>
    </div>
  );
}
