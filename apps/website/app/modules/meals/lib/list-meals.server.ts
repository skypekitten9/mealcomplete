import { and, asc, count, eq, type SQL, sql } from "drizzle-orm";
import type { RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step, user } from "~/db/schema";
import { creatorFor } from "./creator";
import type { MealListQuery, MealListTab } from "./meal-list-query";
import { viewableBy, type Viewer } from "./permissions";
import { hasRecipe } from "./recipe";

const PREVIEW_SIZE = 3;

function inTab(viewer: Viewer, tab: MealListTab): SQL {
  if (tab === "all") return eq(meal.visibility, "public");
  return viewer ? eq(meal.createdBy, viewer.id) : sql`0`;
}

export type MealListing = Awaited<ReturnType<typeof listMeals>>;
export type MealSummary = MealListing["meals"][number];

export async function listMeals(
  context: Readonly<RouterContextProvider>,
  viewer: Viewer,
  query: MealListQuery,
) {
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
    .where(and(viewableBy(viewer), inTab(viewer, query.tab)))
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

  const meals = rows.map(({ createdBy, creatorUsername, ...summary }) => ({
    ...summary,
    creator: creatorFor(viewer, { createdBy, creatorUsername }),
    hasRecipe: hasRecipe(summary.stepCount),
    ingredientPreview: previews
      .filter(({ mealId }) => mealId === summary.id)
      .map(({ text }) => text),
  }));

  return {
    tab: query.tab,
    meals,
    myMealCount: viewer ? await countMealsOwnedBy(db, viewer.id) : null,
  };
}

async function countMealsOwnedBy(db: ReturnType<typeof getDb>, userId: string) {
  const [row] = await db.select({ count: count() }).from(meal).where(eq(meal.createdBy, userId));
  return row?.count ?? 0;
}
