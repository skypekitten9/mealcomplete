import { getUser } from "../modules/auth/index.server";
import { MealList } from "../modules/meals";
import { listMeals } from "../modules/meals/index.server";
import { breadcrumbs } from "../modules/shell";
import { getD1 } from "../db/client.server";
import type { Route } from "./+types/meals";

export const handle = breadcrumbs(() => [{ label: "Meals" }]);

export function meta(): Route.MetaDescriptors {
  return [{ title: "Meals" }];
}

export function loader({ context, request }: Route.LoaderArgs) {
  return listMeals(getD1(context), getUser(context), new URL(request.url));
}

export default function Meals({ loaderData }: Route.ComponentProps) {
  return <MealList listing={loaderData} />;
}
