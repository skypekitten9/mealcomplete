import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { PlusIcon } from "lucide-react";
import { Link } from "react-router";
import { ByLine } from "./by-line";
import type { MealSummary } from "./list-meals.server";
import { MealsLayout } from "./meals-layout";
import { VisibilityBadge } from "./visibility-badge";

export function MealList({ meals, canSignIn }: { meals: MealSummary[]; canSignIn: boolean }) {
  return (
    <MealsLayout>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-semibold">Meals</h1>
        {/* Shown to visitors too: the New Meal page sends them to sign in and back. */}
        {canSignIn && (
          <Button render={<Link to="/meals/new" />} nativeButton={false}>
            <PlusIcon data-icon="inline-start" />
            New Meal
          </Button>
        )}
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {meals.map((summary) => (
          <li key={summary.id}>
            <MealCard summary={summary} />
          </li>
        ))}
      </ul>
    </MealsLayout>
  );
}

function MealCard({ summary }: { summary: MealSummary }) {
  const hiddenIngredients = summary.ingredientCount - summary.ingredientPreview.length;

  return (
    <Link
      to={`/meals/${summary.id}`}
      className="block h-full rounded-2xl transition-shadow hover:ring-2 hover:ring-foreground/15"
    >
      <Card className="h-full">
        <CardHeader>
          <CardTitle className="text-lg">{summary.name}</CardTitle>
          {summary.description && (
            <CardDescription className="line-clamp-2">{summary.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-3">
          {summary.ingredientPreview.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {summary.ingredientPreview.map((text, index) => (
                <Badge key={index} variant="secondary" className="max-w-full">
                  <span className="truncate">{text}</span>
                </Badge>
              ))}
              {hiddenIngredients > 0 && (
                <span className="px-1 py-0.5 text-xs text-muted-foreground">
                  {`+${hiddenIngredients} more`}
                </span>
              )}
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="tabular-nums">
              {`${plural(summary.ingredientCount, "Ingredient")} · ${plural(summary.stepCount, "Step")}`}
            </span>
            {!summary.hasRecipe && <Badge variant="outline">No Recipe yet</Badge>}
          </div>
          <div className="flex items-center justify-between gap-2">
            <ByLine creator={summary.creator} />
            {/* Only an owner needs telling who can see a Meal: everyone else sees public ones. */}
            {summary.creator.kind === "you" && <VisibilityBadge visibility={summary.visibility} />}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function plural(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
