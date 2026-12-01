import { eq } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { allowedOrForbidden, findMeal, findMealRow, orNotFound } from "./find-meal.server";
import { listRows } from "./list-rows.server";
import type { MealFormValues } from "./meal-form";
import { readMealForm, validateMealForm } from "./meal-form";
import { canEdit, visibilityAfterEdit, type Viewer } from "./permissions";

type Editor = NonNullable<Viewer>;

export async function findMealToEdit(
  context: Readonly<RouterContextProvider>,
  editor: Editor,
  idParam: string,
) {
  const found = orNotFound(await findMeal(context, editor, idParam));
  allowedOrForbidden(found.can.edit);
  const values: MealFormValues = {
    name: found.name,
    description: found.description ?? "",
    ingredients: found.ingredients,
    steps: found.recipe?.steps ?? [],
    visibility: found.visibility,
  };
  return { id: found.id, name: found.name, values, asAdmin: found.can.adminBanner !== null };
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
  const target = orNotFound(await findMealRow(context, editor, idParam));
  allowedOrForbidden(canEdit(editor, target));
  const { id } = target;
  const result = validateMealForm(readMealForm(await request.formData()));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps } = result.meal;
  const visibility = visibilityAfterEdit(editor, target, result.meal.visibility);

  const db = getDb(context);
  // One batch, which D1 runs as a transaction, so a Meal never ends up half saved.
  await db.batch([
    db.update(meal).set({ name, description, visibility }).where(eq(meal.id, id)),
    db.delete(ingredient).where(eq(ingredient.mealId, id)),
    db.delete(step).where(eq(step.mealId, id)),
    db.insert(ingredient).select(listRows(id, ingredients)),
    db.insert(step).select(listRows(id, steps)),
  ]);

  return redirectWithNotice(`/meals/${id}`, `Saved "${name}".`);
}
