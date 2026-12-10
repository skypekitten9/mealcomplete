import { asc, eq } from "drizzle-orm";
import { database } from "~/db/client.server";
import { ingredient, step } from "~/db/schema";
import { creatorFor } from "./creator";
import type { Need, Viewer } from "./meal-access";
import { reachMeal } from "./meal-access.server";
import { hasRecipe } from "./recipe";

export type Meal = Awaited<ReturnType<typeof findMeal>>;

export function findMeal(db: D1Database, viewer: Viewer, idParam: string) {
  return loadMeal(db, viewer, idParam, "view");
}

export async function loadMeal(db: D1Database, viewer: Viewer, idParam: string, need: Need) {
  const target = await reachMeal(db, viewer, idParam, need);
  const { id } = target;

  const orm = database(db);
  const [ingredients, steps] = await Promise.all([
    orm
      .select({ text: ingredient.text })
      .from(ingredient)
      .where(eq(ingredient.mealId, id))
      .orderBy(asc(ingredient.position)),
    orm
      .select({ text: step.text })
      .from(step)
      .where(eq(step.mealId, id))
      .orderBy(asc(step.position)),
  ]);

  return {
    id,
    name: target.name,
    description: target.description,
    creator: creatorFor(viewer, target),
    visibility: target.visibility,
    can: target.can,
    ingredients: ingredients.map((row) => row.text),
    recipe: hasRecipe(steps.length) ? { steps: steps.map((row) => row.text) } : null,
  };
}
