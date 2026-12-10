import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { countOwnedMeals, findMeal, listMeals } from "../index.server";

type Viewer = { id: string; isAdmin: boolean } | null;

const anna = { id: "user_anna", isAdmin: false };
const bo = { id: "user_bo", isAdmin: false };
const admin = { id: "user_admin", isAdmin: true };

const viewers: [string, Viewer][] = [
  ["a visitor", null],
  ["Anna", anna],
  ["Bo", bo],
  ["the Admin", admin],
];

const meals = [
  { name: "Anna's private", createdBy: anna.id, visibility: "private" },
  { name: "Anna's public", createdBy: anna.id, visibility: "public" },
  { name: "Bo's private", createdBy: bo.id, visibility: "private" },
  { name: "Bo's public", createdBy: bo.id, visibility: "public" },
  { name: "Admin's private", createdBy: admin.id, visibility: "private" },
  { name: "Admin's public", createdBy: admin.id, visibility: "public" },
  { name: "Built-in", createdBy: null, visibility: "public" },
  { name: "Built-in private", createdBy: null, visibility: "private" },
] as const;

const ids = new Map<string, number>();

beforeEach(async () => {
  await env.DB.batch(
    [anna, bo, admin].map(({ id, isAdmin }) =>
      env.DB.prepare("INSERT INTO user (id, username, is_admin) VALUES (?, ?, ?)").bind(
        id,
        id.replace("user_", ""),
        isAdmin ? 1 : 0,
      ),
    ),
  );
  ids.clear();
  for (const { name, createdBy, visibility } of meals) {
    const row = await env.DB.prepare(
      "INSERT INTO meal (name, created_by, visibility, created_at) VALUES (?, ?, ?, unixepoch()) RETURNING id",
    )
      .bind(name, createdBy, visibility)
      .first<{ id: number }>();
    if (!row) throw new Error("Inserting the Meal returned no id");
    ids.set(name, row.id);
  }
});

async function listedNames(viewer: Viewer, path: string) {
  const listing = await listMeals(env.DB, viewer, new URL(path, "https://example.test"));
  return listing.meals.map(({ name }) => name).filter((name) => ids.has(name));
}

async function viewableByFind(viewer: Viewer) {
  const names: string[] = [];
  for (const [name, id] of ids) {
    const found = await findMeal(env.DB, viewer, String(id)).catch((error: unknown) => {
      if (error instanceof Response && error.status === 404) return null;
      throw error;
    });
    if (found) names.push(name);
  }
  return names.sort();
}

async function ownedByFind(viewer: Viewer) {
  const names: string[] = [];
  for (const [name, id] of ids) {
    const found = await findMeal(env.DB, viewer, String(id)).catch(() => null);
    if (found?.can.seeVisibility) names.push(name);
  }
  return names.sort();
}

async function viewableByList(viewer: Viewer) {
  const all = await listedNames(viewer, "/meals");
  const mine = viewer ? await listedNames(viewer, "/meals?tab=mine") : [];
  return [...new Set([...all, ...mine])].sort();
}

describe("Meal access", () => {
  it.each([
    ["a visitor", null, ["Admin's public", "Anna's public", "Bo's public", "Built-in"]],
    [
      "Anna",
      anna,
      ["Admin's public", "Anna's private", "Anna's public", "Bo's public", "Built-in"],
    ],
    ["Bo", bo, ["Admin's public", "Anna's public", "Bo's private", "Bo's public", "Built-in"]],
    [
      "the Admin",
      admin,
      ["Admin's private", "Admin's public", "Anna's public", "Bo's public", "Built-in"],
    ],
  ] as const)("lets %s open exactly the Meals they can see", async (_, viewer, expected) => {
    expect(await viewableByFind(viewer)).toEqual(expected);
  });

  it.each(viewers)("lists the same Meals %s can open", async (_, viewer) => {
    expect(await viewableByList(viewer)).toEqual(await viewableByFind(viewer));
  });

  it.each([
    ["Anna", anna, ["Anna's private", "Anna's public"]],
    ["Bo", bo, ["Bo's private", "Bo's public"]],
    ["the Admin", admin, ["Admin's private", "Admin's public"]],
  ] as const)("shows %s the visibility of exactly their own Meals", async (_, viewer, expected) => {
    expect(await ownedByFind(viewer)).toEqual(expected);
  });

  it.each(viewers.filter(([, viewer]) => viewer !== null))(
    "lists and counts as %s's Meals the ones the Meal page treats as theirs",
    async (_, viewer) => {
      const owned = await ownedByFind(viewer);
      expect((await listedNames(viewer, "/meals?tab=mine")).sort()).toEqual(owned);
      expect(await countOwnedMeals(env.DB, viewer!)).toBe(owned.length);
    },
  );

  it("turns away a Meal that doesn't exist the same way as one the Viewer can't see", async () => {
    const hidden = findMeal(env.DB, bo, String(ids.get("Anna's private")));
    const missing = findMeal(env.DB, bo, "999999");

    await expect(hidden).rejects.toMatchObject({ status: 404 });
    await expect(missing).rejects.toMatchObject({ status: 404 });
  });
});
