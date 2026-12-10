import { eq } from "drizzle-orm";
import { data } from "react-router";
import { database } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { allowedOrForbidden, findMeal, findMealRow, orNotFound } from "./find-meal.server";
import { listRows } from "./list-rows.server";
import type { MealFormValues } from "./meal-form";
import { readMealForm, validateMealForm } from "./meal-form";
import { canEdit, visibilityAfterEdit, type Viewer } from "./permissions";

type Editor = NonNullable<Viewer>;

export async function findMealToEdit(db: D1Database, editor: Editor, idParam: string) {
  const found = orNotFound(await findMeal(db, editor, idParam));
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

export async function saveMeal(db: D1Database, editor: Editor, idParam: string, form: FormData) {
  const target = orNotFound(await findMealRow(db, editor, idParam));
  allowedOrForbidden(canEdit(editor, target));
  const { id } = target;
  const result = validateMealForm(readMealForm(form));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps } = result.meal;
  const visibility = visibilityAfterEdit(editor, target, result.meal.visibility);

  const orm = database(db);
  await orm.batch([
    orm.update(meal).set({ name, description, visibility }).where(eq(meal.id, id)),
    orm.delete(ingredient).where(eq(ingredient.mealId, id)),
    orm.delete(step).where(eq(step.mealId, id)),
    orm.insert(ingredient).select(listRows(id, ingredients)),
    orm.insert(step).select(listRows(id, steps)),
  ]);

  return redirectWithNotice(`/meals/${id}`, `Saved "${name}".`);
}
