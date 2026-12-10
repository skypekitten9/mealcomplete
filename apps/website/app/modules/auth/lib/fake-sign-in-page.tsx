import { Button } from "@workspace/ui/components/button";
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import type { ReactNode } from "react";
import { Form } from "react-router";
import { AuthPage } from "./auth-page";

export function FakeSignInPage({ children }: { children?: ReactNode }) {
  return (
    <AuthPage
      title="Sign in"
      description="This is the fake sign-in for development. Any email works, and the same email is always the same User."
    >
      {children}
      <Form method="post" className={children ? "mt-6" : undefined}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" name="email" type="email" required autoFocus />
          </Field>
          <Button type="submit">Sign in</Button>
        </FieldGroup>
      </Form>
    </AuthPage>
  );
}
