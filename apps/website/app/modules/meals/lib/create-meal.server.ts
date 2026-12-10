import { sql } from "drizzle-orm";
import { data } from "react-router";
import { database } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { listRows } from "./list-rows.server";
import { readMealForm, validateMealForm } from "./meal-form";

export async function createMeal(db: D1Database, owner: { id: string }, form: FormData) {
  const result = validateMealForm(readMealForm(form));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps, visibility } = result.meal;

  const orm = database(db);
  const newMealId = sql`(select max(${meal.id}) from ${meal})`;
  const [[created]] = await orm.batch([
    orm
      .insert(meal)
      .values({ name, description, visibility, createdBy: owner.id })
      .returning({ id: meal.id }),
    orm.insert(ingredient).select(listRows(newMealId, ingredients)),
    orm.insert(step).select(listRows(newMealId, steps)),
  ]);
  if (!created) throw new Error("Inserting the Meal returned no id");

  return redirectWithNotice(`/meals/${created.id}`, `Created "${name}" (${visibility}).`);
}
