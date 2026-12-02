import { getUser, requireUser } from "../modules/auth/index.server";
import { MealDetail } from "../modules/meals";
import { findMeal, mealPageAction } from "../modules/meals/index.server";
import type { Route } from "./+types/meal";

export async function loader({ params, context }: Route.LoaderArgs) {
  const meal = await findMeal(context, getUser(context), params.id);
  if (!meal) throw new Response("Not Found", { status: 404 });
  return meal;
}

export function action({ params, context, request }: Route.ActionArgs) {
  return mealPageAction(context, requireUser(context), params.id, request);
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return [{ title: loaderData?.name ?? "Meal not found" }];
}

export default function MealPage({ loaderData }: Route.ComponentProps) {
  return <MealDetail meal={loaderData} />;
}
