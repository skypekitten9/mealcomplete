import { Button } from "@workspace/ui/components/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { Form } from "react-router";
import { AuthPage } from "./auth-page";
import { usernameRejectionMessages, type UsernameRejection } from "./username-messages";

export function UsernameStepPage({
  rejected,
}: {
  rejected?: { reason: UsernameRejection; username: string };
}) {
  return (
    <AuthPage
      title="Pick a Username"
      description="Your Username is shown on the Meals you make public. You can change it later."
    >
      <Form method="post">
        <FieldGroup>
          <Field data-invalid={rejected ? true : undefined}>
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input
              id="username"
              name="username"
              required
              autoFocus
              defaultValue={rejected?.username}
              aria-invalid={rejected ? true : undefined}
            />
            {rejected ? (
              <FieldError>{usernameRejectionMessages[rejected.reason]}</FieldError>
            ) : (
              <FieldDescription>3 to 30 letters, digits, _ or .</FieldDescription>
            )}
          </Field>
          <Button type="submit">Continue</Button>
        </FieldGroup>
      </Form>
      <Form method="post" action="/sign-out" className="mt-4">
        <Button type="submit" variant="link" className="px-0">
          Sign out
        </Button>
      </Form>
    </AuthPage>
  );
}
