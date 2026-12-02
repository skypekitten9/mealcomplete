import { getAccount, getUser } from "../modules/auth/index.server";
import { MealList } from "../modules/meals";
import { listMeals } from "../modules/meals/index.server";
import type { Route } from "./+types/meals";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Meals" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const canSignIn = getAccount(context).kind !== "unavailable";
  return { meals: await listMeals(context, getUser(context)), canSignIn };
}

export default function Meals({ loaderData }: Route.ComponentProps) {
  return <MealList meals={loaderData.meals} canSignIn={loaderData.canSignIn} />;
}
