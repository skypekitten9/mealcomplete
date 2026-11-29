// PROTOTYPE (#24) variant A, "Tabs and pages": today's card grid gains All / My Meals tabs; the
// Meal page gets an owner toolbar or an Admin banner; creating and editing is a full-page form
// with one input per Ingredient and per Step. Round 3: search, a sort menu and infinite scroll;
// A2a–A2c differ only in how cards of different heights sit in the grid (the `layout` prop).
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { cn } from "@workspace/ui/lib/utils";
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  GlobeIcon,
  LockIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShieldIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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

/** How cards sit in the grid: the one axis the A2a–A2c variants disagree on. */
export type Layout = "rows" | "columns" | "masonry";

type ListState = { query: string; shown: number; sort: "az" | "new" };
const STEP = 24;
const FAKE_LATENCY_MS = 700;

export function VariantA(props: VariantProps & { layout: Layout }) {
  const { store, viewer, screen, go, signIn } = props;
  // Lives here, not in ListPage, so opening a Meal and coming back keeps your search and scroll depth.
  const [list, setList] = useState<ListState>({ query: "", shown: STEP, sort: "az" });
  const meal =
    screen.kind === "meal" || screen.kind === "edit"
      ? store.visible.find((m) => m.id === screen.id)
      : undefined;

  return (
    <div className="min-h-svh bg-muted/40">
      <TopBar viewer={viewer} signIn={signIn}>
        <span className="text-muted-foreground">/</span>
        <button type="button" onClick={() => go({ kind: "list" })} className="hover:underline">
          Meals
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
        {screen.kind === "list" && <ListPage {...props} list={list} setList={setList} />}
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
              Back to Meals
            </Button>
          </p>
        )}
      </main>
    </div>
  );
}

function ListPage({
  store,
  viewer,
  screen,
  go,
  signIn,
  layout,
  list,
  setList,
}: VariantProps & {
  layout: Layout;
  list: ListState;
  setList: (next: ListState) => void;
}) {
  const tab = screen.kind === "list" && screen.tab === "mine" ? "mine" : "all";
  const mine = store.visible.filter((m) => isOwner(m, viewer));
  const inTab = tab === "mine" ? mine : store.visible.filter((m) => m.visibility === "public");
  const q = list.query.trim().toLowerCase();
  const matching = inTab
    .filter(
      (m) =>
        q === "" ||
        m.name.toLowerCase().includes(q) ||
        m.ingredients.some((i) => i.toLowerCase().includes(q)),
    )
    .sort((a, b) => (list.sort === "new" ? b.id - a.id : a.name.localeCompare(b.name)));
  const visibleMeals = matching.slice(0, list.shown);
  const hasMore = visibleMeals.length < matching.length;

  // Infinite scroll: when the sentinel below the grid comes into view, "fetch" the next 24.
  const sentinel = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);
  const latest = useRef(list);
  latest.current = list;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading) return;
        setLoading(true);
        // Stands in for the loader round trip, so the skeletons can be judged.
        setTimeout(() => {
          setList({ ...latest.current, shown: latest.current.shown + STEP });
          setLoading(false);
        }, FAKE_LATENCY_MS);
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, setList]);

  function switchTab(key: "all" | "mine") {
    setList({ ...list, shown: STEP });
    go({ kind: "list", tab: key });
  }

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
              onClick={() => switchTab(key)}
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

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="relative min-w-64 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            className={cn(inputClass, "pl-9")}
            placeholder="Search by name or Ingredient"
            value={list.query}
            onChange={(e) => setList({ ...list, query: e.target.value, shown: STEP })}
          />
        </label>
        <SortMenu value={list.sort} onChange={(sort) => setList({ ...list, sort, shown: STEP })} />
        <span className="text-sm text-muted-foreground tabular-nums">
          {matching.length} {matching.length === 1 ? "Meal" : "Meals"}
        </span>
      </div>

      {tab === "mine" && mine.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">You haven't created any Meals yet.</p>
          <Button className="mt-4" onClick={() => go({ kind: "new" })}>
            Create your first Meal
          </Button>
        </div>
      ) : matching.length === 0 ? (
        <p className="mt-6 text-center text-muted-foreground">No Meals match "{list.query}".</p>
      ) : (
        <CardLayout
          layout={layout}
          meals={visibleMeals}
          skeletons={loading ? Math.min(3, matching.length - visibleMeals.length) : 0}
          viewer={viewer}
          tab={tab}
          go={go}
        />
      )}
      <div ref={sentinel} aria-hidden />
      {!hasMore && matching.length > STEP && (
        <p className="mt-8 text-center text-sm text-muted-foreground">That's every Meal.</p>
      )}
    </>
  );
}

const SORT_LABELS = { az: "A–Z", new: "Newest first" } as const;

function SortMenu({
  value,
  onChange,
}: {
  value: ListState["sort"];
  onChange: (sort: ListState["sort"]) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        <ArrowUpDownIcon data-icon="inline-start" />
        {SORT_LABELS[value]}
        <ChevronDownIcon data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(v) => onChange(v as ListState["sort"])}
        >
          {(Object.keys(SORT_LABELS) as ListState["sort"][]).map((key) => (
            <DropdownMenuRadioItem key={key} value={key}>
              {SORT_LABELS[key]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type CardLayoutProps = {
  layout: Layout;
  meals: ProtoMeal[];
  skeletons: number;
  viewer: VariantProps["viewer"];
  tab: "all" | "mine";
  go: VariantProps["go"];
};

function CardLayout({ layout, meals, skeletons, viewer, tab, go }: CardLayoutProps) {
  const columnCount = useColumnCount();
  const cards = [
    ...meals.map((meal) => (
      <MealCard
        key={meal.id}
        meal={meal}
        viewer={viewer}
        tab={tab}
        go={go}
        stretch={layout === "rows"}
      />
    )),
    ...Array.from({ length: skeletons }, (_, i) => <SkeletonCard key={`skeleton-${i}`} />),
  ];

  if (layout === "rows") {
    // Every card in a row is as tall as the tallest one.
    return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards}</div>;
  }
  if (layout === "columns") {
    // CSS columns: cards keep their own height, but order runs down each column, and appending
    // more Meals reflows earlier cards into other columns.
    return (
      <div className="mt-6 gap-4 sm:columns-2 lg:columns-3 [&>*]:mb-4 [&>*]:break-inside-avoid">
        {cards}
      </div>
    );
  }
  // Masonry: card i goes in column i % n, so order still reads across rows and appending never
  // moves a card that's already on screen.
  const columns = Array.from({ length: columnCount }, (_, c) =>
    cards.filter((_, i) => i % columnCount === c),
  );
  return (
    <div className="mt-6 flex gap-4">
      {columns.map((column, c) => (
        <div key={c} className="flex min-w-0 flex-1 flex-col gap-4">
          {column}
        </div>
      ))}
    </div>
  );
}

/** Matches the grid's breakpoints: 1 column, 2 from `sm`, 3 from `lg`. */
function useColumnCount() {
  const [count, setCount] = useState(3);
  useEffect(() => {
    const sm = window.matchMedia("(min-width: 40rem)");
    const lg = window.matchMedia("(min-width: 64rem)");
    const update = () => setCount(lg.matches ? 3 : sm.matches ? 2 : 1);
    update();
    sm.addEventListener("change", update);
    lg.addEventListener("change", update);
    return () => {
      sm.removeEventListener("change", update);
      lg.removeEventListener("change", update);
    };
  }, []);
  return count;
}

function MealCard({
  meal,
  viewer,
  tab,
  go,
  stretch,
}: {
  meal: ProtoMeal;
  viewer: VariantProps["viewer"];
  tab: "all" | "mine";
  go: VariantProps["go"];
  stretch: boolean;
}) {
  const preview = meal.ingredients.slice(0, 3);
  const hidden = meal.ingredients.length - preview.length;
  return (
    <button
      type="button"
      onClick={() => go({ kind: "meal", id: meal.id })}
      className={cn(
        "block w-full rounded-2xl text-left transition-shadow hover:ring-2 hover:ring-foreground/15",
        stretch && "h-full",
      )}
    >
      <Card className={cn(stretch && "h-full")}>
        <CardHeader>
          <CardTitle className="text-lg">{meal.name}</CardTitle>
          {meal.description && <CardDescription>{meal.description}</CardDescription>}
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-3">
          <div className="flex flex-wrap gap-1">
            {preview.map((text, index) => (
              <Badge key={index} variant="secondary" className="max-w-full">
                <span className="truncate">{text}</span>
              </Badge>
            ))}
            {hidden > 0 && (
              <span className="px-1 py-0.5 text-xs text-muted-foreground">+{hidden} more</span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2">
            <ByLine meal={meal} viewer={viewer} />
            {/* On "All" only your own get a marker; on "My Meals" every card shows its visibility. */}
            {(tab === "mine" || isOwner(meal, viewer)) && (
              <VisibilityBadge visibility={meal.visibility} />
            )}
          </div>
        </CardContent>
      </Card>
    </button>
  );
}

function SkeletonCard() {
  return (
    <Card aria-hidden className="animate-pulse">
      <CardHeader className="gap-2">
        <div className="h-5 w-2/3 rounded-md bg-muted" />
        <div className="h-4 w-full rounded-md bg-muted" />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex gap-1">
          <div className="h-5 w-20 rounded-full bg-muted" />
          <div className="h-5 w-16 rounded-full bg-muted" />
          <div className="h-5 w-24 rounded-full bg-muted" />
        </div>
        <div className="h-3 w-1/3 rounded-md bg-muted" />
      </CardContent>
    </Card>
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
        hint="Press Enter to add the next one."
        rows={draft.ingredients}
        onChange={(ingredients) => setDraft({ ...draft, ingredients })}
        addLabel="Add Ingredient"
      />
      <RowList
        title="Recipe"
        hint="Optional. Press Enter for the next Step, Shift+Enter for a new line within one. A Meal without Steps has no Recipe."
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
  rows: stored,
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
  // Always show at least one row to type into; empty rows are dropped on save.
  const rows = stored.length ? stored : [""];
  const fields = useRef<(HTMLInputElement | HTMLTextAreaElement | null)[]>([]);
  const [focusAt, setFocusAt] = useState<number | null>(null);

  // Focus after React has rendered the row we just added or moved to.
  useEffect(() => {
    if (focusAt === null) return;
    fields.current[focusAt]?.focus();
    setFocusAt(null);
  }, [focusAt]);

  function set(index: number, value: string) {
    onChange(rows.map((r, i) => (i === index ? value : r)));
  }
  function move(index: number, delta: number) {
    const next = [...rows];
    const [row] = next.splice(index, 1);
    next.splice(index + delta, 0, row);
    onChange(next);
  }
  function insertAfter(index: number) {
    const next = [...rows];
    next.splice(index + 1, 0, "");
    onChange(next);
    setFocusAt(index + 1);
  }

  function onKeyDown(index: number, e: React.KeyboardEvent) {
    // Enter commits this row and moves on; Shift+Enter is a line break inside a Step.
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (rows[index].trim() === "") return;
      if (rows[index + 1] === "") setFocusAt(index + 1);
      else insertAfter(index);
    }
    // Backspace on an empty row removes it and goes back to the one above.
    if (e.key === "Backspace" && rows[index] === "" && rows.length > 1) {
      e.preventDefault();
      onChange(rows.filter((_, i) => i !== index));
      setFocusAt(Math.max(0, index - 1));
    }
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
            <Badge variant="secondary" className="mt-1 size-7 shrink-0 tabular-nums">
              {index + 1}
            </Badge>
          )}
          {numbered ? (
            <AutoGrowTextarea
              ref={(el) => {
                fields.current[index] = el;
              }}
              value={row}
              placeholder={index === 0 ? "e.g. Boil the pasta in salted water." : ""}
              onChange={(value) => set(index, value)}
              onKeyDown={(e) => onKeyDown(index, e)}
            />
          ) : (
            <input
              ref={(el) => {
                fields.current[index] = el;
              }}
              className={inputClass}
              value={row}
              placeholder={index === 0 ? "e.g. 200 g spaghetti" : ""}
              onChange={(e) => set(index, e.target.value)}
              onKeyDown={(e) => onKeyDown(index, e)}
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
            disabled={rows.length === 1 && row === ""}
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
        onClick={() => insertAfter(rows.length - 1)}
      >
        <PlusIcon data-icon="inline-start" />
        {addLabel}
      </Button>
    </div>
  );
}

/** One line tall when empty, grows with its text, never shows a resize handle. */
function AutoGrowTextarea({
  ref,
  value,
  placeholder,
  onChange,
  onKeyDown,
}: {
  ref: (el: HTMLTextAreaElement | null) => void;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
}) {
  const own = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = own.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={(el) => {
        own.current = el;
        ref(el);
      }}
      rows={1}
      className={cn(inputClass, "resize-none overflow-hidden")}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
    />
  );
}
