import { count, eq } from "drizzle-orm";
import type { RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { meal } from "~/db/schema";

export async function countOwnedMeals(
  context: Readonly<RouterContextProvider>,
  owner: { id: string },
) {
  const row = await getDb(context)
    .select({ total: count() })
    .from(meal)
    .where(eq(meal.createdBy, owner.id))
    .get();
  return row?.total ?? 0;
}
