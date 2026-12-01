import { sql } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { ingredient, meal, step } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { readMealForm, validateMealForm } from "./meal-form";

/**
 * The New Meal form's action. Responds 400 with per-field errors and what was typed, or creates
 * the Meal, owned by `owner`, and redirects to its page with a notice.
 */
export async function createMeal(
  context: Readonly<RouterContextProvider>,
  owner: { id: string },
  request: Request,
) {
  const result = validateMealForm(readMealForm(await request.formData()));
  if (!result.ok) return data({ errors: result.errors, values: result.values }, { status: 400 });
  const { name, description, ingredients, steps, visibility } = result.meal;

  const db = getDb(context);
  // One batch, so a Meal is never left without its Ingredients. The batch runs as a transaction
  // and SQLite gives a new row the highest id, so max(id) is the Meal the batch just inserted.
  const newMealId = sql`(select max(${meal.id}) from ${meal})`;
  // json_each keeps each list to one bound parameter, under D1's limit of 100 per statement.
  // The columns are the table's own, in order: id (null, so SQLite picks it), meal_id, position, text.
  const rows = (list: string[]) =>
    sql`select null, ${newMealId}, key, value from json_each(${JSON.stringify(list)})`;
  const [[created]] = await db.batch([
    db
      .insert(meal)
      .values({ name, description, visibility, createdBy: owner.id })
      .returning({ id: meal.id }),
    db.insert(ingredient).select(rows(ingredients)),
    db.insert(step).select(rows(steps)),
  ]);
  if (!created) throw new Error("Inserting the Meal returned no id");

  return redirectWithNotice(`/meals/${created.id}`, `Created "${name}" (${visibility}).`);
}
