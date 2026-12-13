import { requireUser } from "../modules/auth/index.server";
import { EditMealPage } from "../modules/meals";
import { findMealToEdit, saveMeal } from "../modules/meals/index.server";
import { breadcrumbs } from "../modules/shell";
import { getD1 } from "../db/client.server";
import type { Route } from "./+types/edit-meal";

export const handle = breadcrumbs(({ meal }: Route.ComponentProps["loaderData"]) => [
  { label: "Meals", to: "/meals" },
  { label: meal.name, to: `/meals/${meal.id}` },
  { label: "Edit" },
]);

export async function loader({ params, context }: Route.LoaderArgs) {
  const user = requireUser(context);
  return { meal: await findMealToEdit(getD1(context), user, params.id), username: user.username };
}

export function meta({ loaderData }: Route.MetaArgs): Route.MetaDescriptors {
  return [{ title: loaderData ? `Edit ${loaderData.meal.name}` : "Meal not found" }];
}

export async function action({ params, context, request }: Route.ActionArgs) {
  const editor = requireUser(context);
  return saveMeal(getD1(context), editor, params.id, await request.formData());
}

export default function EditMeal({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <EditMealPage meal={loaderData.meal} username={loaderData.username} rejected={actionData} />
  );
}
