import { count } from "drizzle-orm";
import { database } from "~/db/client.server";
import { meal } from "~/db/schema";
import { ownedBy } from "./meal-access";

export async function countOwnedMeals(db: D1Database, owner: { id: string }) {
  const row = await database(db).select({ total: count() }).from(meal).where(ownedBy(owner)).get();
  return row?.total ?? 0;
}
