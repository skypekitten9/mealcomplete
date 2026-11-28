import { Badge } from "@workspace/ui/components/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { asc, count, eq, sql } from "drizzle-orm";
import { Link } from "react-router";
import { PageHeader } from "../components/page-header";
import { getDb } from "../db/client.server";
import { ingredient, meal, step } from "../db/schema";
import type { Route } from "./+types/meals";

const PREVIEW_SIZE = 3;

export function meta(): Route.MetaDescriptors {
  return [{ title: "Meals" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const db = getDb(context);
  const ingredientCount = db
    .select({ mealId: ingredient.mealId, count: count().as("ingredient_count") })
    .from(ingredient)
    .groupBy(ingredient.mealId)
    .as("ingredient_count");
  const stepCount = db
    .select({ mealId: step.mealId, count: count().as("step_count") })
    .from(step)
    .groupBy(step.mealId)
    .as("step_count");

  const meals = await db
    .select({
      id: meal.id,
      name: meal.name,
      description: meal.description,
      ingredientCount: sql<number>`coalesce(${ingredientCount.count}, 0)`,
      stepCount: sql<number>`coalesce(${stepCount.count}, 0)`,
    })
    .from(meal)
    .leftJoin(ingredientCount, eq(ingredientCount.mealId, meal.id))
    .leftJoin(stepCount, eq(stepCount.mealId, meal.id))
    .orderBy(asc(meal.name));

  const ranked = db
    .select({
      mealId: ingredient.mealId,
      text: ingredient.text,
      rank: sql<number>`row_number() over (partition by ${ingredient.mealId} order by ${ingredient.position})`.as(
        "rank",
      ),
    })
    .from(ingredient)
    .as("ranked");
  const previews = await db
    .select({ mealId: ranked.mealId, text: ranked.text })
    .from(ranked)
    .where(sql`${ranked.rank} <= ${PREVIEW_SIZE}`)
    .orderBy(ranked.mealId, sql`${ranked.rank}`);

  return {
    meals: meals.map((m) => ({
      ...m,
      ingredientPreview: previews.filter(({ mealId }) => mealId === m.id).map(({ text }) => text),
    })),
  };
}

export default function Meals({ loaderData }: Route.ComponentProps) {
  return (
    <div className="min-h-svh bg-muted/40">
      <PageHeader />
      <main className="mx-auto max-w-5xl p-4">
        <h1 className="font-heading text-3xl font-semibold">Meals</h1>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loaderData.meals.map((m) => (
            <li key={m.id}>
              <MealCard meal={m} />
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

type MealSummary = Route.ComponentProps["loaderData"]["meals"][number];

function MealCard({ meal }: { meal: MealSummary }) {
  const hiddenIngredients = meal.ingredientCount - meal.ingredientPreview.length;

  return (
    <Link to={`/meals/${meal.id}`} className="group block h-full rounded-xl">
      <Card className="h-full transition-shadow group-hover:ring-foreground/25">
        <CardHeader>
          <CardTitle className="font-heading text-lg">{meal.name}</CardTitle>
          {meal.description && (
            <CardDescription className="line-clamp-2">{meal.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="mt-auto flex flex-col gap-3">
          {meal.ingredientPreview.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {meal.ingredientPreview.map((text, index) => (
                <Badge key={index} variant="secondary" className="max-w-full font-normal">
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
              {`${plural(meal.ingredientCount, "Ingredient")} · ${plural(meal.stepCount, "Step")}`}
            </span>
            {meal.stepCount === 0 && <Badge variant="outline">No Recipe yet</Badge>}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function plural(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
