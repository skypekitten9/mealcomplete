import { isOwner, type Viewer } from "./permissions";

export type Creator = { kind: "built-in" } | { kind: "you" } | { kind: "user"; username: string };

export function creatorFor(
  viewer: Viewer,
  row: { createdBy: string | null; creatorUsername: string | null },
): Creator {
  if (row.createdBy === null) return { kind: "built-in" };
  if (isOwner(viewer, row)) return { kind: "you" };
  return { kind: "user", username: row.creatorUsername ?? "" };
}
