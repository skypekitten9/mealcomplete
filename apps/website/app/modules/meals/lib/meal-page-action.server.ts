import { eq } from "drizzle-orm";
import { data } from "react-router";
import { database } from "~/db/client.server";
import { meal } from "~/db/schema";
import { redirectWithNotice } from "~/modules/notices/index.server";
import { canView, isOwner, type Need, type Viewer } from "./meal-access";
import { reachMeal } from "./meal-access.server";

type PageNeed = Exclude<Need, "view" | "edit">;

function needFor(intent: FormDataEntryValue | null): PageNeed | null {
  if (intent === "make-public") return { visibility: "public" };
  if (intent === "make-private") return { visibility: "private" };
  if (intent === "delete") return "delete";
  return null;
}

export async function mealPageAction(
  db: D1Database,
  viewer: NonNullable<Viewer>,
  idParam: string,
  form: FormData,
) {
  const need = needFor(form.get("intent"));
  const target = await reachMeal(db, viewer, idParam, need ?? "view");
  const { id } = target;
  const orm = database(db);

  if (need === null) {
    return data({ error: "Unknown intent" }, { status: 400 });
  }
  if (need === "delete") {
    await orm.delete(meal).where(eq(meal.id, id));
    return redirectWithNotice(
      "/meals",
      isOwner(viewer, target)
        ? `Deleted "${target.name}" permanently.`
        : `Removed "${target.name}".`,
    );
  }
  const { visibility } = need;
  await orm.update(meal).set({ visibility }).where(eq(meal.id, id));
  const stillVisible = canView(viewer, { ...target, visibility });
  return redirectWithNotice(
    stillVisible ? `/meals/${id}` : "/meals",
    `"${target.name}" is now ${visibility}.`,
  );
}
