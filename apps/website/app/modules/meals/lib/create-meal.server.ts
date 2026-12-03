import { sql } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { listRows } from "./list-rows.server";
import { readMealForm, validateMealForm } from "./meal-form";

export async function createMeal(
  context: Readonly<RouterContextProvider>,
  owner: { id: string },
  request: Request,
) {
  const result = validateMealForm(readMealForm(await request.formData()));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps, visibility } = result.meal;

  const db = getDb(context);
  const newMealId = sql`(select max(${meal.id}) from ${meal})`;
  const [[created]] = await db.batch([
    db
      .insert(meal)
      .values({ name, description, visibility, createdBy: owner.id })
      .returning({ id: meal.id }),
    db.insert(ingredient).select(listRows(newMealId, ingredients)),
    db.insert(step).select(listRows(newMealId, steps)),
  ]);
  if (!created) throw new Error("Inserting the Meal returned no id");

  return redirectWithNotice(`/meals/${created.id}`, `Created "${name}" (${visibility}).`);
}
