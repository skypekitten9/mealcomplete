// PROTOTYPE: throwaway. Question: how should a Meal page show its Ingredients and Recipe?
// Three variants of the Meal page, switchable via `?variant=A|B|C`; `?meal=no-recipe` shows a Meal without a Recipe.
// Data is hardcoded in memory; the real page will load it from D1.
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Separator } from "@workspace/ui/components/separator";
import { cn } from "@workspace/ui/lib/utils";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChefHatIcon,
  LeafIcon,
  ListIcon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { PrototypeSwitcher } from "../components/prototype-switcher";
import { ThemeToggle } from "../components/theme-toggle";

type Meal = {
  name: string;
  description: string | null;
  ingredients: string[];
  recipe: { steps: string[] } | null;
};

const meals: Record<string, Meal> = {
  curry: {
    name: "Chickpea curry",
    description: "A mild, creamy weeknight curry with spinach. Good with rice or flatbread.",
    ingredients: [
      "1 tbsp vegetable oil",
      "1 onion, finely chopped",
      "3 garlic cloves, crushed",
      "1 thumb of ginger, grated",
      "2 tbsp curry paste",
      "400 g tin chopped tomatoes",
      "400 ml tin coconut milk",
      "2 × 400 g tins chickpeas, drained",
      "100 g baby spinach",
      "1 lime",
      "Salt to taste",
    ],
    recipe: {
      steps: [
        "Heat the oil in a large pan over a medium heat and fry the onion for 8 minutes until soft and golden.",
        "Add the garlic and ginger and cook for 1 minute, stirring so they don't catch.",
        "Stir in the curry paste and cook for another minute until fragrant.",
        "Pour in the chopped tomatoes and coconut milk, bring to a simmer, then add the chickpeas.",
        "Simmer uncovered for 15 minutes, stirring now and then, until the sauce has thickened.",
        "Stir through the spinach until it wilts, squeeze in the lime juice and season with salt.",
      ],
    },
  },
  "no-recipe": {
    name: "Greek yoghurt bowl",
    description: null,
    ingredients: ["200 g Greek yoghurt", "1 handful of berries", "1 tbsp honey", "30 g granola"],
    recipe: null,
  },
};

const variants = [
  { key: "A", name: "Cookbook page" },
  { key: "B", name: "Split view with checklists" },
  { key: "C", name: "Cook mode" },
];

export function meta() {
  return [{ title: "PROTOTYPE · Meal page" }];
}

export default function PrototypeMeal() {
  const [searchParams] = useSearchParams();
  const variant = searchParams.get("variant") ?? "A";
  const mealKey = searchParams.get("meal") === "no-recipe" ? "no-recipe" : "curry";
  const meal = meals[mealKey];

  const otherMeal = new URLSearchParams(searchParams);
  otherMeal.set("meal", mealKey === "curry" ? "no-recipe" : "curry");

  return (
    <>
      {/* key resets in-memory state (ticks, current step) when switching variant or Meal. */}
      <div key={`${variant}-${mealKey}`}>
        {variant === "A" && <VariantA meal={meal} />}
        {variant === "B" && <VariantB meal={meal} />}
        {variant === "C" && <VariantC meal={meal} />}
      </div>
      <PrototypeSwitcher
        variants={variants}
        current={variant}
        extra={
          <Link
            to={`?${otherMeal}`}
            replace
            preventScrollReset
            className="rounded-full border border-background/30 px-2 py-0.5 text-xs"
          >
            {mealKey === "curry" ? "Show Meal without Recipe" : "Show Meal with Recipe"}
          </Link>
        }
      />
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

function NoRecipe({ className }: { className?: string }) {
  return (
    <p
      className={cn("rounded-xl border border-dashed p-4 text-sm text-muted-foreground", className)}
    >
      This Meal doesn't have a Recipe yet.
    </p>
  );
}

/** A: one readable column, like a printed cookbook page. Everything visible, nothing interactive. */
function VariantA({ meal }: { meal: Meal }) {
  return (
    <div className="min-h-svh pb-24">
      <PageHeader />
      <main className="mx-auto max-w-2xl px-6 py-8">
        <h1 className="font-heading text-4xl font-semibold">{meal.name}</h1>
        {meal.description && (
          <p className="mt-3 text-lg text-muted-foreground">{meal.description}</p>
        )}
        <Separator className="my-8" />

        <section>
          <h2 className="font-heading text-xl font-medium">Ingredients</h2>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 marker:text-brand">
            {meal.ingredients.map((ingredient) => (
              <li key={ingredient}>{ingredient}</li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="font-heading text-xl font-medium">Recipe</h2>
          {meal.recipe ? (
            <ol className="mt-4 space-y-5">
              {meal.recipe.steps.map((step, i) => (
                <li key={step} className="flex gap-4">
                  <span className="font-heading text-2xl font-semibold text-brand tabular-nums">
                    {i + 1}
                  </span>
                  <p className="pt-1 leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          ) : (
            <NoRecipe className="mt-4" />
          )}
        </section>
      </main>
    </div>
  );
}

/** B: ingredients pinned beside the steps, both tickable, for cooking with the page open. */
function VariantB({ meal }: { meal: Meal }) {
  const [gotIngredients, setGotIngredients] = useState<Set<number>>(new Set());
  const [doneSteps, setDoneSteps] = useState<Set<number>>(new Set());

  function toggle(set: Set<number>, setter: (s: Set<number>) => void, i: number) {
    const next = new Set(set);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setter(next);
  }

  return (
    <div className="min-h-svh bg-muted/40 pb-24">
      <PageHeader />
      <main className="mx-auto max-w-5xl px-4 py-4">
        <div className="mb-6 px-2">
          <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
          {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-[18rem_1fr] md:items-start">
          <Card className="md:sticky md:top-4">
            <CardContent>
              <div className="flex items-baseline justify-between">
                <h2 className="font-heading font-medium">Ingredients</h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {gotIngredients.size}/{meal.ingredients.length}
                </span>
              </div>
              <ul className="mt-3 space-y-1">
                {meal.ingredients.map((ingredient, i) => {
                  const got = gotIngredients.has(i);
                  return (
                    <li key={ingredient}>
                      <button
                        type="button"
                        onClick={() => toggle(gotIngredients, setGotIngredients, i)}
                        className="flex w-full items-start gap-2 rounded-md p-1 text-left text-sm hover:bg-muted"
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border",
                            got && "border-primary bg-primary text-primary-foreground",
                          )}
                        >
                          {got && <CheckIcon className="size-3" />}
                        </span>
                        <span className={cn(got && "text-muted-foreground line-through")}>
                          {ingredient}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <section className="space-y-3">
            {meal.recipe ? (
              meal.recipe.steps.map((step, i) => {
                const done = doneSteps.has(i);
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() => toggle(doneSteps, setDoneSteps, i)}
                    className={cn(
                      "flex w-full gap-4 rounded-xl bg-card p-5 text-left ring-1 ring-foreground/10 transition-opacity",
                      done && "opacity-50",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold tabular-nums",
                        done && "bg-primary text-primary-foreground",
                      )}
                    >
                      {done ? <CheckIcon className="size-4" /> : i + 1}
                    </span>
                    <span className="pt-1.5 leading-relaxed">{step}</span>
                  </button>
                );
              })
            ) : (
              <NoRecipe className="bg-card" />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

/** C: an overview first, then a focused one-step-at-a-time mode with large text for the kitchen. */
function VariantC({ meal }: { meal: Meal }) {
  const [step, setStep] = useState<number | null>(null);
  const [showIngredients, setShowIngredients] = useState(false);
  const steps = meal.recipe?.steps ?? [];

  if (step === null) {
    return (
      <div className="min-h-svh pb-24">
        <PageHeader />
        <main className="mx-auto max-w-xl px-6 py-10 text-center">
          <ChefHatIcon className="mx-auto size-10 text-brand" />
          <h1 className="mt-4 font-heading text-4xl font-semibold">{meal.name}</h1>
          {meal.description && <p className="mt-3 text-muted-foreground">{meal.description}</p>}
          <p className="mt-6 text-sm text-muted-foreground">
            {meal.ingredients.length} Ingredients
            {meal.recipe && ` · ${steps.length} Steps`}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {meal.ingredients.map((ingredient) => (
              <span key={ingredient} className="rounded-full bg-secondary px-3 py-1 text-sm">
                {ingredient}
              </span>
            ))}
          </div>
          {meal.recipe ? (
            <Button size="lg" className="mt-10" onClick={() => setStep(0)}>
              Start cooking <ArrowRightIcon data-icon="inline-end" />
            </Button>
          ) : (
            <NoRecipe className="mt-10" />
          )}
        </main>
      </div>
    );
  }

  const isLast = step === steps.length - 1;

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <div className="h-1.5 bg-muted">
        <div
          className="h-full bg-primary transition-all"
          style={{ width: `${((step + 1) / steps.length) * 100}%` }}
        />
      </div>
      <header className="flex items-center justify-between p-4">
        <Button variant="ghost" size="sm" onClick={() => setStep(null)}>
          <XIcon data-icon="inline-start" /> Exit
        </Button>
        <span className="text-sm text-muted-foreground tabular-nums">
          Step {step + 1} of {steps.length}
        </span>
        <Button variant="outline" size="sm" onClick={() => setShowIngredients((v) => !v)}>
          <ListIcon data-icon="inline-start" /> Ingredients
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 pb-40">
        <p className="max-w-2xl text-center font-heading text-2xl leading-relaxed md:text-4xl">
          {steps[step]}
        </p>
      </main>

      {showIngredients && (
        <aside className="fixed inset-x-0 bottom-0 max-h-[50svh] overflow-y-auto rounded-t-3xl bg-card p-6 pb-32 shadow-2xl ring-1 ring-foreground/10">
          <h2 className="font-heading font-medium">Ingredients</h2>
          <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
            {meal.ingredients.map((ingredient) => (
              <li key={ingredient}>{ingredient}</li>
            ))}
          </ul>
        </aside>
      )}

      <footer className="fixed inset-x-0 bottom-16 flex justify-center gap-3">
        <Button variant="outline" size="lg" disabled={step === 0} onClick={() => setStep(step - 1)}>
          <ArrowLeftIcon data-icon="inline-start" /> Back
        </Button>
        <Button size="lg" onClick={() => setStep(isLast ? null : step + 1)}>
          {isLast ? "Done" : "Next"}
          {isLast ? (
            <CheckIcon data-icon="inline-end" />
          ) : (
            <ArrowRightIcon data-icon="inline-end" />
          )}
        </Button>
      </footer>
    </div>
  );
}
