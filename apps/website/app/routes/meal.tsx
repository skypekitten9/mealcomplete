import { Card, CardContent } from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { cn } from "@workspace/ui/lib/utils";
import { asc, eq } from "drizzle-orm";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../components/page-header";
import { getDb } from "../db/client.server";
import { ingredient, meal, step } from "../db/schema";
import type { Route } from "./+types/meal";

export async function loader({ params, context }: Route.LoaderArgs) {
  const id = Number(params.id);
  if (!/^\d+$/.test(params.id) || !Number.isSafeInteger(id)) {
    throw new Response("Not Found", { status: 404 });
  }

  const db = getDb(context);
  const [found] = await db
    .select({ name: meal.name, description: meal.description })
    .from(meal)
    .where(eq(meal.id, id));
  if (!found) {
    throw new Response("Not Found", { status: 404 });
  }

  const [ingredients, steps] = await Promise.all([
    db
      .select({ text: ingredient.text })
      .from(ingredient)
      .where(eq(ingredient.mealId, id))
      .orderBy(asc(ingredient.position)),
    db
      .select({ text: step.text })
      .from(step)
      .where(eq(step.mealId, id))
      .orderBy(asc(step.position)),
  ]);

  return {
    name: found.name,
    description: found.description,
    ingredients: ingredients.map((row) => row.text),
    recipe: steps.length > 0 ? { steps: steps.map((row) => row.text) } : null,
  };
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return [{ title: loaderData?.name ?? "Meal not found" }];
}

export default function MealPage({ loaderData: meal }: Route.ComponentProps) {
  return (
    <div className="min-h-svh bg-muted/40">
      <PageHeader mealName={meal.name} />
      <main className="mx-auto max-w-5xl p-4 pb-12">
        <div className="mb-6">
          <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
          {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-[18rem_1fr] md:items-start">
          <Ingredients ingredients={meal.ingredients} />
          {meal.recipe ? (
            <Steps steps={meal.recipe.steps} />
          ) : (
            <p className="rounded-xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
              This Meal doesn't have a Recipe yet.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

function useTicks() {
  const [ticked, setTicked] = useState<ReadonlySet<number>>(new Set());

  function toggle(index: number) {
    setTicked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return [ticked, toggle] as const;
}

function Ingredients({ ingredients }: { ingredients: string[] }) {
  const [ticked, toggle] = useTicks();

  return (
    <Card className="md:sticky md:top-4">
      <CardContent>
        <div className="flex items-baseline justify-between">
          <h2 className="font-heading font-medium">Ingredients</h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {ticked.size} / {ingredients.length}
          </span>
        </div>
        <ul className="mt-3 flex flex-col gap-1">
          {ingredients.map((text, index) => {
            const isTicked = ticked.has(index);
            return (
              // Ingredients are free text, so two can read the same; the position is the identity.
              <li key={index}>
                <label className="flex cursor-pointer items-start gap-2 rounded-md p-1 hover:bg-muted">
                  <Checkbox
                    className="mt-0.5"
                    checked={isTicked}
                    onCheckedChange={() => toggle(index)}
                  />
                  <span className={cn(isTicked && "text-muted-foreground line-through")}>
                    {text}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function Steps({ steps }: { steps: string[] }) {
  const [done, toggle] = useTicks();

  return (
    <ol className="flex flex-col gap-3">
      {steps.map((text, index) => {
        const isDone = done.has(index);
        return (
          <li key={index}>
            <button
              type="button"
              aria-pressed={isDone}
              onClick={() => toggle(index)}
              className={cn(
                "flex w-full gap-4 rounded-xl bg-card p-5 text-left ring-1 ring-foreground/10 transition-opacity",
                isDone && "opacity-50",
              )}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold tabular-nums",
                  isDone && "bg-primary text-primary-foreground",
                )}
              >
                {isDone ? <CheckIcon className="size-4" /> : index + 1}
              </span>
              <span className="pt-1.5 leading-relaxed">{text}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
