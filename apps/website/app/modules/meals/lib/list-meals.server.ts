import { and, asc, count, desc, eq, inArray, or, type SQL, sql } from "drizzle-orm";
import type { RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step, user } from "~/db/schema";
import { creatorFor } from "./creator";
import { countOwnedMeals } from "./owned-meal-count.server";
import {
  MEAL_PAGE_SIZE,
  type MealListQuery,
  type MealListSort,
  type MealListTab,
} from "./meal-list-query";
import { viewableBy, type Viewer } from "./permissions";
import { hasRecipe } from "./recipe";

const PREVIEW_SIZE = 3;

function inTab(viewer: Viewer, tab: MealListTab): SQL {
  if (tab === "all") return eq(meal.visibility, "public");
  return viewer ? eq(meal.createdBy, viewer.id) : sql`0`;
}

function matching(search: string): SQL | undefined {
  if (!search) return undefined;
  // SQLite's LIKE ignores ASCII capitals; escaping keeps the User's % and _ literal.
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    sql`${meal.name} like ${pattern} escape '\\'`,
    sql`exists (select 1 from ${ingredient} where ${ingredient.mealId} = ${meal.id} and ${ingredient.text} like ${pattern} escape '\\')`,
  );
}

// Ties fall back to the id, so every page of the list sees the same order.
function orderFor(sort: MealListSort): SQL[] {
  return sort === "newest"
    ? [desc(meal.createdAt), desc(meal.id)]
    : [sql`${meal.name} collate nocase`, asc(meal.id)];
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

  const where = and(viewableBy(viewer), inTab(viewer, query.tab), matching(query.search));
  const [rows, [{ total } = { total: 0 }]] = await Promise.all([
    db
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
      .where(where)
      .orderBy(...orderFor(query.sort))
      .limit(MEAL_PAGE_SIZE)
      .offset(query.offset),
    db.select({ total: count() }).from(meal).where(where),
  ]);

  const ranked = db
    .select({
      mealId: ingredient.mealId,
      text: ingredient.text,
      rank: sql<number>`row_number() over (partition by ${ingredient.mealId} order by ${ingredient.position})`.as(
        "rank",
      ),
    })
    .from(ingredient)
    .where(
      inArray(
        ingredient.mealId,
        rows.map(({ id }) => id),
      ),
    )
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
    query,
    meals,
    total,
    more: query.offset + meals.length < total,
    myMealCount: viewer ? await countOwnedMeals(context, viewer) : null,
  };
}
