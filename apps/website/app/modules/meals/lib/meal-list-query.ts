export type MealListTab = "all" | "mine";

export type MealListQuery = { tab: MealListTab };

// Unknown values fall back to the defaults, so a hand-edited URL still shows a list.
export function readMealListQuery(url: string): MealListQuery {
  const params = new URL(url).searchParams;
  return { tab: params.get("tab") === "mine" ? "mine" : "all" };
}
