// PROTOTYPE: throwaway. Question: how should /meals list the Meals?
// Three variants of the Meal list, switchable via `?variant=A|B|C`. Each Meal links to the chosen Meal page (variant B).
// Data is hardcoded in memory; the real page will load it from D1. Meals are sorted by name, as agreed.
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
import { ArrowRightIcon, ChevronRightIcon, LeafIcon } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PrototypeSwitcher } from "../components/prototype-switcher";
import { ThemeToggle } from "../components/theme-toggle";
import { meals, type Meal } from "../prototype-meals";

const variants = [
  { key: "A", name: "Card grid" },
  { key: "B", name: "Compact index" },
  { key: "C", name: "List with preview" },
];

type Entry = { key: string; meal: Meal };

const entries: Entry[] = Object.entries(meals)
  .map(([key, meal]) => ({ key, meal }))
  .sort((a, b) => a.meal.name.localeCompare(b.meal.name));

const mealHref = (key: string) => `/prototype/meal?variant=B&meal=${key}`;

export function meta() {
  return [{ title: "PROTOTYPE · Meals" }];
}

export default function PrototypeMeals() {
  const [searchParams] = useSearchParams();
  const variant = searchParams.get("variant") ?? "A";

  return (
    <>
      <div key={variant}>
        {variant === "A" && <VariantA entries={entries} />}
        {variant === "B" && <VariantB entries={entries} />}
        {variant === "C" && <VariantC entries={entries} />}
      </div>
      <PrototypeSwitcher variants={variants} current={variant} />
    </>
  );
}

function PageHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between p-4">
      <span className="flex items-center gap-2 text-sm font-medium text-brand">
        <LeafIcon className="size-5" />
        Mealcomplete
      </span>
      <ThemeToggle />
    </header>
  );
}

function Counts({ meal }: { meal: Meal }) {
  return (
    <span className="tabular-nums">
      {meal.ingredients.length} Ingredients
      {meal.recipe && ` · ${meal.recipe.steps.length} Steps`}
    </span>
  );
}

function NoRecipeBadge() {
  return <Badge variant="outline">No Recipe yet</Badge>;
}

/** A: a grid of cards. Each card is a small summary with an ingredient preview. */
function VariantA({ entries }: { entries: Entry[] }) {
  return (
    <div className="min-h-svh bg-muted/40 pb-24">
      <PageHeader />
      <main className="mx-auto max-w-5xl px-4 py-4">
        <h1 className="px-2 font-heading text-3xl font-semibold">Meals</h1>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map(({ key, meal }) => (
            <Link key={key} to={mealHref(key)} className="group">
              <Card className="h-full transition-shadow group-hover:ring-foreground/25">
                <CardHeader>
                  <CardTitle className="font-heading text-lg">{meal.name}</CardTitle>
                  {meal.description && (
                    <CardDescription className="line-clamp-2">{meal.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="mt-auto flex flex-col gap-3">
                  <div className="flex flex-wrap gap-1">
                    {meal.ingredients.slice(0, 3).map((ingredient) => (
                      <span
                        key={ingredient}
                        className="max-w-full truncate rounded-full bg-secondary px-2 py-0.5 text-xs"
                      >
                        {ingredient}
                      </span>
                    ))}
                    {meal.ingredients.length > 3 && (
                      <span className="px-1 py-0.5 text-xs text-muted-foreground">
                        +{meal.ingredients.length - 3} more
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <Counts meal={meal} />
                    {!meal.recipe && <NoRecipeBadge />}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

/** B: a dense alphabetical index of rows. It scans fast and stays usable with hundreds of Meals. */
function VariantB({ entries }: { entries: Entry[] }) {
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    const letter = entry.meal.name[0].toUpperCase();
    groups.set(letter, [...(groups.get(letter) ?? []), entry]);
  }

  return (
    <div className="min-h-svh pb-24">
      <PageHeader />
      <main className="mx-auto max-w-2xl px-4 py-4">
        <div className="flex items-baseline justify-between px-2">
          <h1 className="font-heading text-3xl font-semibold">Meals</h1>
          <span className="text-sm text-muted-foreground tabular-nums">{entries.length} Meals</span>
        </div>
        <nav className="mt-4 flex gap-1 px-2">
          {[...groups.keys()].map((letter) => (
            <a
              key={letter}
              href={`#letter-${letter}`}
              className="flex size-7 items-center justify-center rounded-md text-sm font-medium hover:bg-muted"
            >
              {letter}
            </a>
          ))}
        </nav>
        {[...groups].map(([letter, group]) => (
          <section key={letter} id={`letter-${letter}`} className="mt-6">
            <h2 className="border-b px-2 pb-1 text-xs font-semibold text-brand">{letter}</h2>
            <ul>
              {group.map(({ key, meal }) => (
                <li key={key}>
                  <Link
                    to={mealHref(key)}
                    className="flex items-center gap-3 border-b px-2 py-3 hover:bg-muted/60"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{meal.name}</div>
                      <div className="truncate text-sm text-muted-foreground">
                        {meal.description ?? meal.ingredients.join(", ")}
                      </div>
                    </div>
                    <div className="hidden shrink-0 text-right text-xs text-muted-foreground sm:block">
                      {meal.recipe ? <Counts meal={meal} /> : <NoRecipeBadge />}
                    </div>
                    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
}

/** C: a list beside a live preview of the selected Meal, so you can browse without leaving the page. */
function VariantC({ entries }: { entries: Entry[] }) {
  const [selected, setSelected] = useState(entries[0].key);
  const meal = meals[selected];

  return (
    <div className="flex h-svh flex-col">
      <PageHeader />
      <main className="mx-auto grid min-h-0 w-full max-w-5xl flex-1 gap-4 px-4 pb-24 md:grid-cols-[16rem_1fr]">
        <ul className="min-h-0 overflow-y-auto rounded-xl ring-1 ring-foreground/10">
          {entries.map(({ key, meal: m }) => (
            <li key={key}>
              <button
                type="button"
                onClick={() => setSelected(key)}
                className={cn(
                  "flex w-full flex-col items-start gap-0.5 border-b px-4 py-3 text-left hover:bg-muted/60",
                  key === selected && "bg-secondary hover:bg-secondary",
                )}
              >
                <span className="font-medium">{m.name}</span>
                <span className="text-xs text-muted-foreground">
                  {m.recipe ? <Counts meal={m} /> : "No Recipe yet"}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <section className="hidden min-h-0 overflow-y-auto rounded-xl bg-muted/40 p-6 md:block">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
              {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
            </div>
            <Button render={<Link to={mealHref(selected)} />}>
              Open <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h2 className="font-heading font-medium">Ingredients</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm marker:text-brand">
                {meal.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-heading font-medium">Recipe</h2>
              {meal.recipe ? (
                <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm marker:text-brand">
                  {meal.recipe.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  This Meal doesn't have a Recipe yet.
                </p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
