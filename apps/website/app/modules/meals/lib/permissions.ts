import { eq, or, type SQL } from "drizzle-orm";
import { meal } from "~/db/schema";
import type { Visibility } from "./meal-form";

export type Viewer = { id: string; isAdmin: boolean } | null;

type MealAccess = { createdBy: string | null; visibility: Visibility };

export function canView(viewer: Viewer, target: MealAccess) {
  return target.visibility === "public" || isOwner(viewer, target);
}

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

export function canChangeVisibility(viewer: Viewer, target: MealAccess, to: Visibility) {
  if (isOwner(viewer, target)) return true;
  return isAdminOnPublic(viewer, target) && target.createdBy !== null && to === "private";
}

export function visibilityAfterEdit(viewer: Viewer, target: MealAccess, requested: Visibility) {
  return isOwner(viewer, target) ? requested : target.visibility;
}

export function mealPermissions(viewer: Viewer, target: MealAccess) {
  const other: Visibility = target.visibility === "public" ? "private" : "public";
  const moderating = !isOwner(viewer, target) && isAdminOnPublic(viewer, target);
  return {
    edit: canEdit(viewer, target),
    changeVisibilityTo: canChangeVisibility(viewer, target, other) ? other : null,
    delete: canDelete(viewer, target),
    adminBanner: moderating ? (target.createdBy === null ? "built-in" : "user") : null,
    seeVisibility: isOwner(viewer, target),
  } as const;
}
