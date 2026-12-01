import { requireUser } from "../modules/auth/index.server";
import { NewMealPage } from "../modules/meals";
import { createMeal } from "../modules/meals/index.server";
import type { Route } from "./+types/new-meal";

export function meta(): Route.MetaDescriptors {
  return [{ title: "New Meal" }];
}

export function loader({ context }: Route.LoaderArgs) {
  return { username: requireUser(context).username };
}

export function action({ context, request }: Route.ActionArgs) {
  return createMeal(context, requireUser(context), request);
}

export default function NewMeal({ loaderData, actionData }: Route.ComponentProps) {
  return <NewMealPage username={loaderData.username} rejected={actionData} />;
}
