import { eq } from "drizzle-orm";
import { database } from "~/db/client.server";
import { meal, user } from "~/db/schema";
import { allows, offers, type Need, type Viewer } from "./meal-access";

function parseMealId(param: string) {
  const id = Number(param);
  return /^\d+$/.test(param) && Number.isSafeInteger(id) ? id : null;
}

export async function reachMeal(db: D1Database, viewer: Viewer, idParam: string, need: Need) {
  const id = parseMealId(idParam);
  const row =
    id === null
      ? undefined
      : await database(db)
          .select({
            id: meal.id,
            name: meal.name,
            description: meal.description,
            createdBy: meal.createdBy,
            visibility: meal.visibility,
            creatorUsername: user.username,
          })
          .from(meal)
          .leftJoin(user, eq(user.id, meal.createdBy))
          .where(eq(meal.id, id))
          .get();
  if (!row || !allows(viewer, row, "view")) throw new Response("Not Found", { status: 404 });
  if (!allows(viewer, row, need)) throw new Response("Forbidden", { status: 403 });
  return { ...row, can: offers(viewer, row) };
}
