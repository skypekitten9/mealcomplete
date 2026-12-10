import { eq, or, type SQL } from "drizzle-orm";
import { meal } from "~/db/schema";
import type { Visibility } from "./meal-form";

export type Viewer = { id: string; isAdmin: boolean } | null;

export type MealAccess = { createdBy: string | null; visibility: Visibility };

export type Need = "view" | "edit" | "delete" | { visibility: Visibility };

export function isOwner(viewer: Viewer, target: Pick<MealAccess, "createdBy">) {
  return viewer !== null && target.createdBy === viewer.id;
}

export function ownedBy(owner: { id: string }): SQL {
  return eq(meal.createdBy, owner.id);
}

export function canView(viewer: Viewer, target: MealAccess) {
  return target.visibility === "public" || isOwner(viewer, target);
}

export function visibleTo(viewer: Viewer): SQL | undefined {
  const isPublic = eq(meal.visibility, "public");
  return viewer ? or(isPublic, ownedBy(viewer)) : isPublic;
}

function isAdminOnPublic(viewer: Viewer, target: MealAccess) {
  return viewer !== null && viewer.isAdmin && target.visibility === "public";
}

function canChange(viewer: Viewer, target: MealAccess) {
  return isOwner(viewer, target) || isAdminOnPublic(viewer, target);
}

function canChangeVisibility(viewer: Viewer, target: MealAccess, to: Visibility) {
  if (isOwner(viewer, target)) return true;
  return isAdminOnPublic(viewer, target) && target.createdBy !== null && to === "private";
}

export function allows(viewer: Viewer, target: MealAccess, need: Need) {
  if (!canView(viewer, target)) return false;
  if (need === "view") return true;
  if (need === "edit" || need === "delete") return canChange(viewer, target);
  return canChangeVisibility(viewer, target, need.visibility);
}

export function seesVisibility(viewer: Viewer, target: Pick<MealAccess, "createdBy">) {
  return isOwner(viewer, target);
}

export function offers(viewer: Viewer, target: MealAccess) {
  const other: Visibility = target.visibility === "public" ? "private" : "public";
  const owner = isOwner(viewer, target);
  const moderating = !owner && isAdminOnPublic(viewer, target);
  return {
    edit: canChange(viewer, target),
    changeVisibilityTo: canChangeVisibility(viewer, target, other) ? other : null,
    delete: canChange(viewer, target),
    chooseVisibilityOnEdit: owner,
    adminBanner: moderating ? (target.createdBy === null ? "built-in" : "user") : null,
    seeVisibility: seesVisibility(viewer, target),
  } as const;
}
