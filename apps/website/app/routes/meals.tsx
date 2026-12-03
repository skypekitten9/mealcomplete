import { getAccount, getUser, requireUser } from "../modules/auth/index.server";
import { MealList } from "../modules/meals";
import { listMeals, readMealListQuery } from "../modules/meals/index.server";
import type { Route } from "./+types/meals";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Meals" }];
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const query = readMealListQuery(request.url);
  const viewer = query.tab === "mine" ? requireUser(context) : getUser(context);
  const canSignIn = getAccount(context).kind !== "unavailable";
  return { ...(await listMeals(context, viewer, query)), canSignIn };
}

export default function Meals({ loaderData }: Route.ComponentProps) {
  return <MealList listing={loaderData} canSignIn={loaderData.canSignIn} />;
}
