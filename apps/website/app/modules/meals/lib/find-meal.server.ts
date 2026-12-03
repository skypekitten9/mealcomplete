import { asc, eq } from "drizzle-orm";
import type { RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step, user } from "~/db/schema";
import { creatorFor } from "./creator";
import { canView, mealPermissions, type Viewer } from "./permissions";
import { hasRecipe } from "./recipe";

export type Meal = NonNullable<Awaited<ReturnType<typeof findMeal>>>;

export function parseMealId(param: string) {
  const id = Number(param);
  return /^\d+$/.test(param) && Number.isSafeInteger(id) ? id : null;
}

export async function findMealRow(
  context: Readonly<RouterContextProvider>,
  viewer: Viewer,
  idParam: string,
) {
  const id = parseMealId(idParam);
  if (id === null) return null;

  const [mealRow] = await getDb(context)
    .select({
      id: meal.id,
      name: meal.name,
      description: meal.description,
      createdBy: meal.createdBy,
      visibility: meal.visibility,
      creatorUsername: user.username,
    })
    .from(meal)
    .leftJoin(user, eq(user.id, meal.createdBy))
    .where(eq(meal.id, id));
  return mealRow && canView(viewer, mealRow) ? mealRow : null;
}

export function orNotFound<T>(found: T | null): T {
  if (found === null) throw new Response("Not Found", { status: 404 });
  return found;
}

export function allowedOrForbidden(allowed: boolean) {
  if (!allowed) throw new Response("Forbidden", { status: 403 });
}

export async function findMeal(
  context: Readonly<RouterContextProvider>,
  viewer: Viewer,
  idParam: string,
) {
  const mealRow = await findMealRow(context, viewer, idParam);
  if (!mealRow) return null;
  const { id } = mealRow;

  const db = getDb(context);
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
    creator: creatorFor(viewer, mealRow),
    visibility: mealRow.visibility,
    can: mealPermissions(viewer, mealRow),
    ingredients: ingredients.map((row) => row.text),
    recipe: hasRecipe(steps.length) ? { steps: steps.map((row) => row.text) } : null,
  };
}
