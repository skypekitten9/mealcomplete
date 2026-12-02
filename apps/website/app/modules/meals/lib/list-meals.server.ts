import { asc, count, eq, sql } from "drizzle-orm";
import type { RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step, user } from "~/db/schema";
import { creatorFor } from "./creator";
import { viewableBy, type Viewer } from "./permissions";
import { hasRecipe } from "./recipe";

const PREVIEW_SIZE = 3;

export type MealSummary = Awaited<ReturnType<typeof listMeals>>[number];

export async function listMeals(context: Readonly<RouterContextProvider>, viewer: Viewer) {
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

  const rows = await db
    .select({
      id: meal.id,
      name: meal.name,
      description: meal.description,
      createdBy: meal.createdBy,
      creatorUsername: user.username,
      visibility: meal.visibility,
      ingredientCount: sql<number>`coalesce(${ingredientCount.count}, 0)`,
      stepCount: sql<number>`coalesce(${stepCount.count}, 0)`,
    })
    .from(meal)
    .leftJoin(user, eq(user.id, meal.createdBy))
    .leftJoin(ingredientCount, eq(ingredientCount.mealId, meal.id))
    .leftJoin(stepCount, eq(stepCount.mealId, meal.id))
    .where(viewableBy(viewer))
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

  return rows.map(({ createdBy, creatorUsername, ...summary }) => ({
    ...summary,
    creator: creatorFor(viewer, { createdBy, creatorUsername }),
    hasRecipe: hasRecipe(summary.stepCount),
    ingredientPreview: previews
      .filter(({ mealId }) => mealId === summary.id)
      .map(({ text }) => text),
  }));
}
