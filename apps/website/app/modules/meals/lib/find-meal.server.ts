import { asc, eq } from "drizzle-orm";
import type { RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { hasRecipe } from "./recipe";

export type Meal = NonNullable<Awaited<ReturnType<typeof findMeal>>>;

function parseMealId(param: string) {
  const id = Number(param);
  return /^\d+$/.test(param) && Number.isSafeInteger(id) ? id : null;
}

/** Takes the raw `:id` route param; returns null both for a malformed id and a missing Meal. */
export async function findMeal(context: Readonly<RouterContextProvider>, idParam: string) {
  const id = parseMealId(idParam);
  if (id === null) return null;

  const db = getDb(context);
  const [mealRow] = await db
    .select({ name: meal.name, description: meal.description })
    .from(meal)
    .where(eq(meal.id, id));
  if (!mealRow) return null;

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
