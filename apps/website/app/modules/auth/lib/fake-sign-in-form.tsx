import type { ReactNode } from "react";
import { Form } from "react-router";
import { withReturnPath } from "./return-path";
import { signInPath } from "./sign-in-path";

export function FakeSignInForm({
  email,
  returnTo,
  children,
}: {
  email: string;
  returnTo?: string;
  children: ReactNode;
}) {
  return (
    <Form
      method="post"
      action={returnTo === undefined ? undefined : withReturnPath(signInPath, returnTo)}
    >
      <input type="hidden" name="email" value={email} />
      {children}
    </Form>
  );
}
