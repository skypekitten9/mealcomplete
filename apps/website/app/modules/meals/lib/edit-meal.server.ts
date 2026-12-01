import { eq, sql } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { findMeal } from "./find-meal.server";
import type { MealFormValues } from "./meal-form";
import { readMealForm, validateMealForm } from "./meal-form";
import type { Viewer } from "./permissions";

type Editor = NonNullable<Viewer>;

// A Meal the editor can't see is 404, like a missing one; one they see but may not change is 403.
async function findEditableMeal(
  context: Readonly<RouterContextProvider>,
  editor: Editor,
  idParam: string,
) {
  const found = await findMeal(context, editor, idParam);
  if (!found) throw new Response("Not Found", { status: 404 });
  if (!found.can.edit) throw new Response("Forbidden", { status: 403 });
  return found;
}

/** The Edit Meal page's data: the Meal's id and name, and the form filled in as the Meal is. */
export async function findMealToEdit(
  context: Readonly<RouterContextProvider>,
  editor: Editor,
  idParam: string,
) {
  const found = await findEditableMeal(context, editor, idParam);
  const values: MealFormValues = {
    name: found.name,
    description: found.description ?? "",
    ingredients: found.ingredients,
    steps: found.recipe?.steps ?? [],
    visibility: found.visibility,
  };
  // Only an Admin can edit a Meal that isn't theirs.
  const asAdmin = found.creator.kind !== "you";
  return { id: found.id, name: found.name, values, asAdmin };
}

/**
 * The Edit Meal form's action. Responds 400 with per-field errors and what was typed, or replaces
 * the Meal and redirects to its page with a notice.
 */
export async function saveMeal(
  context: Readonly<RouterContextProvider>,
  editor: Editor,
  idParam: string,
  request: Request,
) {
  const found = await findEditableMeal(context, editor, idParam);
  const { id } = found;
  const result = validateMealForm(readMealForm(await request.formData()));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps } = result.meal;
  // An Admin editing someone else's Meal never changes who can see it, whatever the request says:
  // that would let them make a Built-in Meal private or make anything public.
  const visibility = found.creator.kind === "you" ? result.meal.visibility : found.visibility;

  const db = getDb(context);
  // json_each keeps each list to one bound parameter, under D1's limit of 100 per statement.
  // The columns are the table's own, in order: id (null, so SQLite picks it), meal_id, position, text.
  const rows = (list: string[]) =>
    sql`select null, ${id}, key, value from json_each(${JSON.stringify(list)})`;
  // One batch, which D1 runs as a transaction, so a Meal never ends up half saved.
  await db.batch([
    db.update(meal).set({ name, description, visibility }).where(eq(meal.id, id)),
    db.delete(ingredient).where(eq(ingredient.mealId, id)),
    db.delete(step).where(eq(step.mealId, id)),
    db.insert(ingredient).select(rows(ingredients)),
    db.insert(step).select(rows(steps)),
  ]);

  return redirectWithNotice(`/meals/${id}`, `Saved "${name}".`);
}
