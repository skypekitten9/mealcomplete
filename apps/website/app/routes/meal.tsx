import { getUser, requireUser } from "../modules/auth/index.server";
import { MealDetail } from "../modules/meals";
import { findMeal, mealPageAction } from "../modules/meals/index.server";
import { breadcrumbs } from "../modules/shell";
import { getD1 } from "../db/client.server";
import type { Route } from "./+types/meal";

export const handle = breadcrumbs((meal: Route.ComponentProps["loaderData"]) => [
  { label: "Meals", to: "/meals" },
  { label: meal.name },
]);

export function loader({ params, context }: Route.LoaderArgs) {
  return findMeal(getD1(context), getUser(context), params.id);
}

export async function action({ params, context, request }: Route.ActionArgs) {
  const viewer = requireUser(context);
  return mealPageAction(getD1(context), viewer, params.id, await request.formData());
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return [{ title: loaderData?.name ?? "Meal not found" }];
}

export default function MealPage({ loaderData }: Route.ComponentProps) {
  return <MealDetail meal={loaderData} />;
}
