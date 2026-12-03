import { sql, type SQL } from "drizzle-orm";

export function listRows(mealId: number | SQL, list: string[]) {
  return sql`select null, ${mealId}, key, value from json_each(${JSON.stringify(list)})`;
}
