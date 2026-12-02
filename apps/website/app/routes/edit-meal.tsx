import { requireUser } from "../modules/auth/index.server";
import { EditMealPage } from "../modules/meals";
import { findMealToEdit, saveMeal } from "../modules/meals/index.server";
import type { Route } from "./+types/edit-meal";

export async function loader({ params, context }: Route.LoaderArgs) {
  const user = requireUser(context);
  return { meal: await findMealToEdit(context, user, params.id), username: user.username };
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return [{ title: loaderData ? `Edit ${loaderData.meal.name}` : "Meal not found" }];
}

export function action({ params, context, request }: Route.ActionArgs) {
  return saveMeal(context, requireUser(context), params.id, request);
}

export default function EditMeal({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <EditMealPage meal={loaderData.meal} username={loaderData.username} rejected={actionData} />
  );
}
