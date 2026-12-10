import { eq } from "drizzle-orm";
import { data } from "react-router";
import { database } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { loadMeal } from "./find-meal.server";
import { listRows } from "./list-rows.server";
import type { Viewer } from "./meal-access";
import { reachMeal } from "./meal-access.server";
import type { MealFormValues } from "./meal-form";
import { readMealForm, validateMealForm } from "./meal-form";

type Editor = NonNullable<Viewer>;

export async function findMealToEdit(db: D1Database, editor: Editor, idParam: string) {
  const found = await loadMeal(db, editor, idParam, "edit");
  const values: MealFormValues = {
    name: found.name,
    description: found.description ?? "",
    ingredients: found.ingredients,
    steps: found.recipe?.steps ?? [],
    visibility: found.visibility,
  };
  return {
    id: found.id,
    name: found.name,
    values,
    chooseVisibility: found.can.chooseVisibilityOnEdit,
    editingAsAdmin: found.can.adminBanner !== null,
  };
}

export async function saveMeal(db: D1Database, editor: Editor, idParam: string, form: FormData) {
  const target = await reachMeal(db, editor, idParam, "edit");
  const { id } = target;
  const result = validateMealForm(readMealForm(form));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps } = result.meal;
  const visibility = target.can.chooseVisibilityOnEdit ? result.meal.visibility : target.visibility;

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
