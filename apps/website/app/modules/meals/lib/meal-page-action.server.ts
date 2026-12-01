import { eq } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { meal } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { parseMealId } from "./find-meal.server";
import { canChangeVisibility, canDelete, canView, isOwner, type Viewer } from "./permissions";

const notFound = () => new Response("Not Found", { status: 404 });
const forbidden = () => new Response("Forbidden", { status: 403 });

/**
 * The Meal page's action: a form post whose `intent` is make-public, make-private or delete.
 * A Meal the viewer can't see is 404, like a missing one; one they may see but not change is 403.
 */
export async function mealPageAction(
  context: Readonly<RouterContextProvider>,
  viewer: Viewer,
  idParam: string,
  request: Request,
) {
  const id = parseMealId(idParam);
  if (id === null) throw notFound();

  const db = getDb(context);
  const target = await db
    .select({ name: meal.name, createdBy: meal.createdBy, visibility: meal.visibility })
    .from(meal)
    .where(eq(meal.id, id))
    .get();
  if (!target || !canView(viewer, target)) throw notFound();

  const intent = (await request.formData()).get("intent");
  switch (intent) {
    case "make-public":
    case "make-private": {
      const visibility = intent === "make-public" ? "public" : "private";
      if (!canChangeVisibility(viewer, target, visibility)) throw forbidden();
      await db.update(meal).set({ visibility }).where(eq(meal.id, id));
      // An Admin who makes someone else's Meal private can no longer see it.
      const stillVisible = canView(viewer, { ...target, visibility });
      return redirectWithNotice(
        stillVisible ? `/meals/${id}` : "/meals",
        `"${target.name}" is now ${visibility}.`,
      );
    }
    case "delete": {
      if (!canDelete(viewer, target)) throw forbidden();
      // Ingredients and Steps cascade from the Meal.
      await db.delete(meal).where(eq(meal.id, id));
      return redirectWithNotice(
        "/meals",
        isOwner(viewer, target)
          ? `Deleted "${target.name}" permanently.`
          : `Removed "${target.name}".`,
      );
    }
    default:
      return data({ error: "Unknown intent" }, { status: 400 });
  }
}
