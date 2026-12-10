import { FakeSignInPage } from "../modules/auth";
import { signIn, signInPage } from "../modules/auth/index.server";
import { SeededUserPicker } from "../modules/seed";
import type { Route } from "./+types/sign-in";

export function meta(): Route.MetaDescriptors {
  return [{ title: "Sign in" }];
}

export function loader({ context, request }: Route.LoaderArgs) {
  return signInPage(context, request);
}

export function action({ context, request }: Route.ActionArgs) {
  return signIn(context, request);
}

export default function SignIn() {
  return (
    <FakeSignInPage>
      <SeededUserPicker />
    </FakeSignInPage>
  );
}
