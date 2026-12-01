import { eq, or, type SQL } from "drizzle-orm";
import { meal } from "~/db/schema";
import type { Visibility } from "./meal-form";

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

export function canEdit(viewer: Viewer, target: MealAccess) {
  return isOwner(viewer, target) || isAdminOnPublic(viewer, target);
}

export function isOwner(viewer: Viewer, target: Pick<MealAccess, "createdBy">) {
  return viewer !== null && target.createdBy === viewer.id;
}

function isAdminOnPublic(viewer: Viewer, target: MealAccess) {
  return viewer !== null && viewer.isAdmin && target.visibility === "public";
}

export function canDelete(viewer: Viewer, target: MealAccess) {
  return isOwner(viewer, target) || isAdminOnPublic(viewer, target);
}

// An Admin may only make a User's public Meal private: a private Built-in Meal would be invisible
// to everyone, and making a Meal public is its owner's choice alone.
export function canChangeVisibility(viewer: Viewer, target: MealAccess, to: Visibility) {
  if (isOwner(viewer, target)) return true;
  return isAdminOnPublic(viewer, target) && target.createdBy !== null && to === "private";
}

// An Admin editing someone else's Meal never changes who can see it, whatever the request says:
// that would let them make a Built-in Meal private or make anything public.
export function visibilityAfterEdit(viewer: Viewer, target: MealAccess, requested: Visibility) {
  return isOwner(viewer, target) ? requested : target.visibility;
}

/** What the Meal page offers this viewer, so the UI never derives permissions itself. */
export function mealPermissions(viewer: Viewer, target: MealAccess) {
  const other: Visibility = target.visibility === "public" ? "private" : "public";
  const moderating = !isOwner(viewer, target) && isAdminOnPublic(viewer, target);
  return {
    edit: canEdit(viewer, target),
    changeVisibilityTo: canChangeVisibility(viewer, target, other) ? other : null,
    delete: canDelete(viewer, target),
    adminBanner: moderating ? (target.createdBy === null ? "built-in" : "user") : null,
    // Only the owner is told who can see their Meal; everyone else only sees public ones.
    seeVisibility: isOwner(viewer, target),
  } as const;
}
