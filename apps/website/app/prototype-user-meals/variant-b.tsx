// PROTOTYPE (#24) variant B, "Library": a sidebar splits My Meals from Public Meals; the right pane
// shows the selected Meal and edits it in place, with Ingredients and Steps as plain
// one-per-line text. Visibility is a live switch in the Meal's header.
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import { GlobeIcon, LockIcon, PencilIcon, PlusIcon, ShieldIcon } from "lucide-react";
import { useState } from "react";
import { ByLine, DeleteButton, inputClass, MealBody, Notice, TopBar } from "./shared";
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

export function VariantB(props: VariantProps) {
  const { store, viewer, screen, go, signIn } = props;
  const mine = store.visible.filter((m) => isOwner(m, viewer));
  const publicMeals = store.visible.filter((m) => m.visibility === "public" && !isOwner(m, viewer));
  const selectedId = screen.kind === "meal" || screen.kind === "edit" ? screen.id : null;
  const selected = store.visible.find((m) => m.id === selectedId);

  return (
    <div className="min-h-svh bg-muted/40">
      <TopBar viewer={viewer} signIn={signIn} />
      <div className="mx-auto grid max-w-5xl gap-4 p-4 pb-24 md:grid-cols-[16rem_1fr]">
        <aside className="flex flex-col gap-6 rounded-2xl bg-card p-3 ring-1 ring-foreground/10 md:sticky md:top-4 md:self-start">
          <section>
            <div className="flex items-center justify-between px-2">
              <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                My Meals
              </h2>
              {viewer.kind === "user" && (
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label="New Meal"
                  onClick={() => go({ kind: "new" })}
                >
                  <PlusIcon />
                </Button>
              )}
            </div>
            {viewer.kind === "visitor" ? (
              <p className="mt-2 px-2 text-sm text-muted-foreground">
                <button type="button" className="underline" onClick={signIn}>
                  Sign in
                </button>{" "}
                to keep your own Meals here.
              </p>
            ) : mine.length === 0 ? (
              <p className="mt-2 px-2 text-sm text-muted-foreground">None yet.</p>
            ) : (
              <SideList meals={mine} selectedId={selectedId} go={go} showLock />
            )}
            {screen.kind === "new" && (
              <div className="mt-1 rounded-lg bg-brand/10 px-2 py-1.5 text-sm italic">
                New Meal…
              </div>
            )}
          </section>
          <section>
            <h2 className="px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Public Meals
            </h2>
            <SideList meals={publicMeals} selectedId={selectedId} go={go} showCreator />
          </section>
        </aside>

        <main>
          <Notice store={store} />
          {screen.kind === "new" && viewer.kind === "user" ? (
            <InPlaceEditor
              key="new"
              initial={emptyDraft()}
              title="New Meal"
              onSave={(draft) => {
                const id = store.create(draft);
                if (id !== null) go({ kind: "meal", id });
              }}
              onCancel={() => go({ kind: "list" })}
              showVisibility
            />
          ) : selected && screen.kind === "edit" && canEdit(selected, viewer) ? (
            <InPlaceEditor
              key={selected.id}
              initial={selected}
              title={
                actsAsAdmin(selected, viewer) ? `Editing ${creatorLabel(selected)}'s Meal` : ""
              }
              onSave={(draft) => {
                store.update(selected.id, draft);
                go({ kind: "meal", id: selected.id });
              }}
              onCancel={() => go({ kind: "meal", id: selected.id })}
            />
          ) : selected ? (
            <Pane {...props} meal={selected} />
          ) : (
            <div className="grid h-64 place-items-center rounded-2xl border border-dashed text-sm text-muted-foreground">
              Pick a Meal on the left.
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function SideList({
  meals,
  selectedId,
  go,
  showLock,
  showCreator,
}: {
  meals: ProtoMeal[];
  selectedId: number | null;
  go: VariantProps["go"];
  showLock?: boolean;
  showCreator?: boolean;
}) {
  return (
    <ul className="mt-1 flex flex-col">
      {meals.map((meal) => (
        <li key={meal.id}>
          <button
            type="button"
            onClick={() => go({ kind: "meal", id: meal.id })}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted",
              meal.id === selectedId && "bg-muted font-medium",
            )}
          >
            <span className="truncate">{meal.name}</span>
            {showLock &&
              (meal.visibility === "private" ? (
                <LockIcon className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <GlobeIcon className="size-3.5 shrink-0 text-muted-foreground" />
              ))}
            {showCreator && (
              <span className="shrink-0 text-xs text-muted-foreground">{creatorLabel(meal)}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

function Pane({ store, viewer, go, meal }: VariantProps & { meal: ProtoMeal }) {
  const owner = isOwner(meal, viewer);
  const admin = actsAsAdmin(meal, viewer);

  return (
    <article>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
          {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
          <ByLine meal={meal} viewer={viewer} />
        </div>
        {(owner || admin) && (
          <div className="flex flex-col items-end gap-2">
            {canChangeVisibility(meal, viewer) && (
              <VisibilitySwitch
                value={meal.visibility}
                // An Admin can only flip it one way; the "Public" side is disabled for them.
                publicDisabled={!owner}
                onChange={(v) => {
                  store.setVisibility(meal.id, v);
                  if (!owner) go({ kind: "list" });
                }}
              />
            )}
            <div className="flex items-center gap-2">
              {admin && <ShieldIcon className="size-4 text-amber-600" aria-label="Admin" />}
              <Button size="sm" variant="ghost" onClick={() => go({ kind: "edit", id: meal.id })}>
                <PencilIcon data-icon="inline-start" />
                Edit
              </Button>
              <DeleteButton
                meal={meal}
                label={admin ? "Remove" : "Delete"}
                onDelete={() => {
                  store.remove(meal.id);
                  go({ kind: "list" });
                }}
              />
            </div>
          </div>
        )}
      </div>
      <MealBody meal={meal} />
    </article>
  );
}

function VisibilitySwitch({
  value,
  onChange,
  publicDisabled,
}: {
  value: ProtoMeal["visibility"];
  onChange: (v: ProtoMeal["visibility"]) => void;
  publicDisabled?: boolean;
}) {
  return (
    <div className="flex rounded-full bg-muted p-0.5 text-sm" role="radiogroup">
      {(
        [
          ["private", LockIcon, "Private"],
          ["public", GlobeIcon, "Public"],
        ] as const
      ).map(([v, Icon, label]) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          disabled={v === "public" && publicDisabled && value !== "public"}
          onClick={() => v !== value && onChange(v)}
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1 disabled:opacity-40",
            value === v ? "bg-background font-medium shadow-sm" : "text-muted-foreground",
          )}
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}

function InPlaceEditor({
  initial,
  title,
  onSave,
  onCancel,
  showVisibility,
}: {
  initial: Draft;
  title: string;
  onSave: (draft: Draft) => void;
  onCancel: () => void;
  showVisibility?: boolean;
}) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description ?? "");
  const [ingredients, setIngredients] = useState(initial.ingredients.join("\n"));
  const [steps, setSteps] = useState(initial.steps.join("\n"));
  const [visibility, setVisibility] = useState(initial.visibility);
  const lines = (text: string) =>
    text
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
  const canSave = name.trim() !== "" && lines(ingredients).length > 0;

  return (
    <article className="flex flex-col gap-4">
      {title && <p className="text-sm text-muted-foreground">{title}</p>}
      <input
        className="w-full rounded-lg bg-transparent font-heading text-3xl font-semibold outline-none placeholder:text-muted-foreground/50 focus-visible:bg-background"
        placeholder="Meal name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />
      <input
        className="w-full rounded-lg bg-transparent text-muted-foreground outline-none placeholder:text-muted-foreground/50 focus-visible:bg-background"
        placeholder="Add a short description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Ingredients
          <textarea
            className={cn(inputClass, "min-h-56 font-normal")}
            placeholder={"200 g spaghetti\n2 cloves garlic\n…"}
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
          />
          <span className="text-xs font-normal text-muted-foreground">
            One per line. Paste a whole list at once.
          </span>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Steps
          <textarea
            className={cn(inputClass, "min-h-56 font-normal")}
            placeholder={"Boil the pasta.\nFry the garlic.\n…"}
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
          />
          <span className="text-xs font-normal text-muted-foreground">
            One Step per line, in order. Leave empty for no Recipe.
          </span>
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <Button
            disabled={!canSave}
            onClick={() =>
              onSave({
                name: name.trim(),
                description: description.trim() || null,
                ingredients: lines(ingredients),
                steps: lines(steps),
                visibility,
              })
            }
          >
            Save
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </div>
        {showVisibility && (
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            Starts as
            <VisibilitySwitch value={visibility} onChange={setVisibility} />
          </span>
        )}
      </div>
    </article>
  );
}
