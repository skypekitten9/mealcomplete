import { Badge } from "@workspace/ui/components/badge";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { cn } from "@workspace/ui/lib/utils";
import { asc, eq } from "drizzle-orm";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { MealsLayout } from "../components/meals-layout";
import { getDb } from "../db/client.server";
import { ingredient, meal, step } from "../db/schema";
import { hasRecipe } from "../recipe";
import type { Route } from "./+types/meal";

function parseMealId(param: string) {
  const id = Number(param);
  return /^\d+$/.test(param) && Number.isSafeInteger(id) ? id : null;
}

function notFound() {
  return new Response("Not Found", { status: 404 });
}

export async function loader({ params, context }: Route.LoaderArgs) {
  const id = parseMealId(params.id);
  if (id === null) throw notFound();

  const db = getDb(context);
  const [mealRow] = await db
    .select({ name: meal.name, description: meal.description })
    .from(meal)
    .where(eq(meal.id, id));
  if (!mealRow) throw notFound();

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
    id,
    name: mealRow.name,
    description: mealRow.description,
    ingredients: ingredients.map((row) => row.text),
    recipe: hasRecipe(steps.length) ? { steps: steps.map((row) => row.text) } : null,
  };
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return [{ title: loaderData?.name ?? "Meal not found" }];
}

export default function MealPage({ loaderData }: Route.ComponentProps) {
  return (
    <MealsLayout mealName={loaderData.name}>
      <div className="mb-6">
        <h1 className="font-heading text-3xl font-semibold">{loaderData.name}</h1>
        {loaderData.description && (
          <p className="mt-1 text-muted-foreground">{loaderData.description}</p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[18rem_1fr] md:items-start">
        {/* Keyed on the Meal so ticks don't carry over when navigating to another Meal. */}
        <Ingredients key={loaderData.id} ingredients={loaderData.ingredients} />
        {loaderData.recipe ? (
          <Steps key={loaderData.id} steps={loaderData.recipe.steps} />
        ) : (
          <p className="rounded-xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
            This Meal doesn't have a Recipe yet.
          </p>
        )}
      </div>
    </MealsLayout>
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
  const [ticked, toggle] = useTicks();

  return (
    <ol className="flex flex-col gap-3">
      {steps.map((text, index) => {
        const isTicked = ticked.has(index);
        return (
          <li key={index}>
            <Card size="sm" className={cn("relative transition-opacity", isTicked && "opacity-50")}>
              <CardContent>
                {/* The ::after overlay stretches the button over the whole Card, so a tap anywhere marks the Step. */}
                <button
                  type="button"
                  aria-pressed={isTicked}
                  onClick={() => toggle(index)}
                  className="flex w-full gap-4 text-left after:absolute after:inset-0"
                >
                  <Badge
                    variant={isTicked ? "default" : "secondary"}
                    className="size-9 tabular-nums"
                  >
                    {isTicked ? <CheckIcon /> : index + 1}
                  </Badge>
                  <span className="pt-1.5 leading-relaxed">{text}</span>
                </button>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ol>
  );
}
