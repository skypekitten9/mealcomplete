import { requireUser } from "../modules/auth/index.server";
import { NewMealPage } from "../modules/meals";
import { createMeal } from "../modules/meals/index.server";
import { breadcrumbs } from "../modules/shell";
import { getD1 } from "../db/client.server";
import type { Route } from "./+types/new-meal";

export const handle = breadcrumbs(() => [{ label: "Meals", to: "/meals" }, { label: "New Meal" }]);

export function meta(): Route.MetaDescriptors {
  return [{ title: "New Meal" }];
}

export function loader({ context }: Route.LoaderArgs) {
  return { username: requireUser(context).username };
}

export async function action({ context, request }: Route.ActionArgs) {
  const author = requireUser(context);
  return createMeal(getD1(context), author, await request.formData());
}

export default function NewMeal({ loaderData, actionData }: Route.ComponentProps) {
  return <NewMealPage username={loaderData.username} rejected={actionData} />;
}
