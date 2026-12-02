import { sql, type SQL } from "drizzle-orm";

// json_each keeps each list to one bound parameter, under D1's limit of 100 per statement.
// The columns are an Ingredient or Step table's own, in order: id (null, so SQLite picks it),
// meal_id, position, text.
export function listRows(mealId: number | SQL, list: string[]) {
  return sql`select null, ${mealId}, key, value from json_each(${JSON.stringify(list)})`;
}
