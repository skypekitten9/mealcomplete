import { eq, or, type SQL } from "drizzle-orm";
import { meal } from "~/db/schema";

type Visibility = "private" | "public";

/** The signed-in User looking at Meals, or null for a visitor. */
export type Viewer = { id: string; isAdmin: boolean } | null;

type MealAccess = { createdBy: string | null; visibility: Visibility };

// The single rule set for what a viewer may do with a Meal. Admins get no extra view rights:
// they never see another User's private Meal.
export function canView(viewer: Viewer, target: MealAccess) {
  return target.visibility === "public" || isOwner(viewer, target);
}

/** canView as a D1 condition, for queries over many Meals. */
export function viewableBy(viewer: Viewer): SQL | undefined {
  const isPublic = eq(meal.visibility, "public");
  return viewer ? or(isPublic, eq(meal.createdBy, viewer.id)) : isPublic;
}

export function isOwner(viewer: Viewer, target: Pick<MealAccess, "createdBy">) {
  return viewer !== null && target.createdBy === viewer.id;
}
