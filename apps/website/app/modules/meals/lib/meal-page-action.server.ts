import { eq } from "drizzle-orm";
import { data, type RouterContextProvider } from "react-router";
import { getDb } from "~/db/client.server";
import { meal } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { allowedOrForbidden, findMealRow, orNotFound } from "./find-meal.server";
import { canChangeVisibility, canDelete, canView, isOwner, type Viewer } from "./permissions";

/** The Meal page's action: a form post whose `intent` is make-public, make-private or delete. */
export async function mealPageAction(
  context: Readonly<RouterContextProvider>,
  viewer: Viewer,
  idParam: string,
  request: Request,
) {
  const target = orNotFound(await findMealRow(context, viewer, idParam));
  const { id } = target;
  const db = getDb(context);

  const intent = (await request.formData()).get("intent");
  switch (intent) {
    case "make-public":
    case "make-private": {
      const visibility = intent === "make-public" ? "public" : "private";
      allowedOrForbidden(canChangeVisibility(viewer, target, visibility));
      await db.update(meal).set({ visibility }).where(eq(meal.id, id));
      // An Admin who makes someone else's Meal private can no longer see it.
      const stillVisible = canView(viewer, { ...target, visibility });
      return redirectWithNotice(
        stillVisible ? `/meals/${id}` : "/meals",
        `"${target.name}" is now ${visibility}.`,
      );
    }
    case "delete": {
      allowedOrForbidden(canDelete(viewer, target));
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
