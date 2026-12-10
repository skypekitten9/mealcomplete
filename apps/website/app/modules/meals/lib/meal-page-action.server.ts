import { eq } from "drizzle-orm";
import { data } from "react-router";
import { database } from "~/db/client.server";
import { meal } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { allowedOrForbidden, findMealRow, orNotFound } from "./find-meal.server";
import { canChangeVisibility, canDelete, canView, isOwner, type Viewer } from "./permissions";

export async function mealPageAction(
  db: D1Database,
  viewer: NonNullable<Viewer>,
  idParam: string,
  form: FormData,
) {
  const target = orNotFound(await findMealRow(db, viewer, idParam));
  const { id } = target;
  const orm = database(db);

  const intent = form.get("intent");
  switch (intent) {
    case "make-public":
    case "make-private": {
      const visibility = intent === "make-public" ? "public" : "private";
      allowedOrForbidden(canChangeVisibility(viewer, target, visibility));
      await orm.update(meal).set({ visibility }).where(eq(meal.id, id));
      const stillVisible = canView(viewer, { ...target, visibility });
      return redirectWithNotice(
        stillVisible ? `/meals/${id}` : "/meals",
        `"${target.name}" is now ${visibility}.`,
      );
    }
    case "delete": {
      allowedOrForbidden(canDelete(viewer, target));
      await orm.delete(meal).where(eq(meal.id, id));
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
