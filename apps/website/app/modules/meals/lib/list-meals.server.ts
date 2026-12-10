import { and, asc, count, desc, eq, inArray, or, type SQL, sql } from "drizzle-orm";
import { database } from "~/db/client.server";
import { ingredient, meal, step, user } from "~/db/schema";
import { signInRedirect } from "~/modules/auth/index.server";
import { creatorFor } from "./creator";
import { countOwnedMeals } from "./owned-meal-count.server";
import {
  MEAL_PAGE_SIZE,
  mealListPath,
  readMealListQuery,
  type MealListSort,
} from "./meal-list-query";
import { ownedBy, seesVisibility, visibleTo, type Viewer } from "./meal-access";
import { hasRecipe } from "./recipe";

const PREVIEW_SIZE = 3;

function inTab(owner: NonNullable<Viewer> | null): SQL {
  return owner ? ownedBy(owner) : eq(meal.visibility, "public");
}

function matching(search: string): SQL | undefined {
  if (!search) return undefined;
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    sql`${meal.name} like ${pattern} escape '\\'`,
    sql`exists (select 1 from ${ingredient} where ${ingredient.mealId} = ${meal.id} and ${ingredient.text} like ${pattern} escape '\\')`,
  );
}

function orderFor(sort: MealListSort): SQL[] {
  return sort === "newest"
    ? [desc(meal.createdAt), desc(meal.id)]
    : [sql`${meal.name} collate nocase`, asc(meal.id)];
}

export type MealListing = Awaited<ReturnType<typeof listMeals>>;
export type MealSummary = MealListing["meals"][number];

export async function listMeals(db: D1Database, viewer: Viewer, url: URL) {
  const query = readMealListQuery(url);
  const owner = query.tab === "mine" ? viewer : null;
  if (query.tab === "mine" && !owner) throw signInRedirect(`${url.pathname}${url.search}`);
  const orm = database(db);
  const ingredientCount = orm
    .select({ mealId: ingredient.mealId, count: count().as("ingredient_count") })
    .from(ingredient)
    .groupBy(ingredient.mealId)
    .as("ingredient_count");
  const stepCount = orm
    .select({ mealId: step.mealId, count: count().as("step_count") })
    .from(step)
    .groupBy(step.mealId)
    .as("step_count");

  const where = and(visibleTo(viewer), inTab(owner), matching(query.search));
  const [rows, [{ total } = { total: 0 }]] = await Promise.all([
    orm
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
    orm.select({ total: count() }).from(meal).where(where),
  ]);

  const ranked = orm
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
  const previews = await orm
    .select({ mealId: ranked.mealId, text: ranked.text })
    .from(ranked)
    .where(sql`${ranked.rank} <= ${PREVIEW_SIZE}`)
    .orderBy(ranked.mealId, sql`${ranked.rank}`);

  const meals = rows.map(({ createdBy, creatorUsername, ...summary }) => ({
    ...summary,
    creator: creatorFor(viewer, { createdBy, creatorUsername }),
    can: { seeVisibility: seesVisibility(viewer, { createdBy }) },
    hasRecipe: hasRecipe(summary.stepCount),
    ingredientPreview: previews
      .filter(({ mealId }) => mealId === summary.id)
      .map(({ text }) => text),
  }));

  const nextOffset = query.offset + meals.length;
  return {
    query,
    meals,
    total,
    nextPage: nextOffset < total ? mealListPath({ ...query, offset: nextOffset }) : null,
    myMealCount: viewer ? await countOwnedMeals(db, viewer) : null,
  };
}
