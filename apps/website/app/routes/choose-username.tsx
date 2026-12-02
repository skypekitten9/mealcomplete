import { UsernameStepPage } from "../modules/auth";
import { chooseUsername, usernameStep } from "../modules/auth/index.server";
import type { Route } from "./+types/choose-username";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Pick a Username" }];
}

export function loader({ context, request }: Route.LoaderArgs) {
  return usernameStep(context, request);
}

export function action({ context, request }: Route.ActionArgs) {
  return chooseUsername(context, request);
}

export default function ChooseUsername({ actionData }: Route.ComponentProps) {
  return <UsernameStepPage rejected={actionData} />;
}
