import { count, eq } from "drizzle-orm";
import { database } from "~/db/client.server";
import { meal } from "~/db/schema";

export async function countOwnedMeals(db: D1Database, owner: { id: string }) {
  const row = await database(db)
    .select({ total: count() })
    .from(meal)
    .where(eq(meal.createdBy, owner.id))
    .get();
  return row?.total ?? 0;
}
