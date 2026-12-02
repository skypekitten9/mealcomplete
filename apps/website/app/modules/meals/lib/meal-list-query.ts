export type MealListTab = "all" | "mine";
export type MealListSort = "name" | "newest";

export type MealListQuery = {
  tab: MealListTab;
  search: string;
  sort: MealListSort;
  offset: number;
};

export const MEAL_PAGE_SIZE = 24;

// Unknown values fall back to the defaults, so a hand-edited URL still shows a list.
export function readMealListQuery(url: string): MealListQuery {
  const params = new URL(url).searchParams;
  const offset = params.get("offset") ?? "";
  return {
    tab: params.get("tab") === "mine" ? "mine" : "all",
    search: params.get("q")?.trim() ?? "",
    sort: params.get("sort") === "newest" ? "newest" : "name",
    offset: /^\d+$/.test(offset) ? Number(offset) : 0,
  };
}

/** The list's URL for a query, leaving defaults out. */
export function mealListPath({ tab, search, sort, offset }: MealListQuery) {
  const params = new URLSearchParams();
  if (tab === "mine") params.set("tab", tab);
  if (search) params.set("q", search);
  if (sort === "newest") params.set("sort", sort);
  if (offset > 0) params.set("offset", String(offset));
  const query = params.toString();
  return query ? `/meals?${query}` : "/meals";
}
