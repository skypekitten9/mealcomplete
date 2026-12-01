import { SettingsPage } from "../modules/auth";
import { requireUser } from "../modules/auth/index.server";
import type { Route } from "./+types/settings";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Settings" }];
}

export function loader({ context }: Route.LoaderArgs) {
  const { username, isAdmin } = requireUser(context);
  return { username, isAdmin };
}

export default function Settings({ loaderData }: Route.ComponentProps) {
  return <SettingsPage user={loaderData} />;
}
