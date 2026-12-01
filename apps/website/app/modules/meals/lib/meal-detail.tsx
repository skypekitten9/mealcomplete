import { Badge } from "@workspace/ui/components/badge";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { cn } from "@workspace/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { ByLine } from "./by-line";
import type { Meal } from "./find-meal.server";
import { MealToolbar } from "./meal-toolbar";
import { MealsLayout } from "./meals-layout";
import { VisibilityBadge } from "./visibility-badge";

export function MealDetail({ meal }: { meal: Meal }) {
  return (
    <MealsLayout mealName={meal.name}>
      <div className="mb-6">
        <MealToolbar meal={meal} />
        <h1 className="font-heading text-3xl font-semibold">{meal.name}</h1>
        {meal.description && <p className="mt-1 text-muted-foreground">{meal.description}</p>}
        <p className="mt-2 flex items-center gap-2">
          <ByLine creator={meal.creator} />
          {/* Only the owner is told who can see their Meal; everyone else only sees public ones. */}
          {meal.creator.kind === "you" && <VisibilityBadge visibility={meal.visibility} />}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[18rem_1fr] md:items-start">
        {/* Keyed on the Meal so ticks don't carry over when navigating to another Meal; the prefixes keep the two sibling keys distinct. */}
        <Ingredients key={`ingredients-${meal.id}`} ingredients={meal.ingredients} />
        {meal.recipe ? (
          <Steps key={`steps-${meal.id}`} steps={meal.recipe.steps} />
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
