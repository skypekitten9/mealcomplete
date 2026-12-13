import { SettingsPage } from "../modules/auth";
import { chooseUsername, deleteAccount, requireUser } from "../modules/auth/index.server";
import { countOwnedMeals } from "../modules/meals/index.server";
import { breadcrumbs } from "../modules/shell";
import { getD1 } from "../db/client.server";
import type { Route } from "./+types/settings";

export const handle = breadcrumbs(() => [{ label: "Settings" }]);

export function meta(): Route.MetaDescriptors {
  return [{ title: "Settings" }];
}

export async function loader({ context }: Route.LoaderArgs) {
  const user = requireUser(context);
  return { username: user.username, mealCount: await countOwnedMeals(getD1(context), user) };
}

export async function action({ context, request }: Route.ActionArgs) {
  requireUser(context);
  const intent = (await request.clone().formData()).get("intent");
  if (intent === "change-username") return chooseUsername(context, request);
  if (intent === "delete-account") return deleteAccount(context, request);
  throw new Response("Bad Request", { status: 400 });
}

export default function Settings({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <SettingsPage
      user={loaderData}
      rejected={actionData && "reason" in actionData ? actionData : undefined}
      deletionRefused={actionData && "deletion" in actionData ? actionData.deletion : undefined}
    />
  );
}
