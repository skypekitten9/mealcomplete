import { Badge } from "@workspace/ui/components/badge";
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
import { DeleteAccountForm } from "./delete-account-form";
import type { DeletionRefusal } from "./deletion-refusal";
import { usernameRejectionMessages, type UsernameRejection } from "./username-messages";

export function SettingsPage({
  user,
  rejected,
  deletionRefused,
}: {
  user: { username: string; isAdmin: boolean; mealCount: number };
  rejected?: { reason: UsernameRejection; username: string };
  deletionRefused?: DeletionRefusal;
}) {
  return (
    <AuthPage
      title="Settings"
      description={
        <span className="flex items-center gap-2">
          Signed in as {user.username}
          {user.isAdmin && <Badge variant="secondary">Admin</Badge>}
        </span>
      }
    >
      <Form method="post">
        <FieldGroup>
          <Field data-invalid={rejected ? true : undefined}>
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input
              id="username"
              name="username"
              required
              defaultValue={rejected?.username ?? user.username}
              aria-invalid={rejected ? true : undefined}
            />
            {rejected ? (
              <FieldError>{usernameRejectionMessages[rejected.reason]}</FieldError>
            ) : (
              <FieldDescription>3 to 30 letters, digits, _ or .</FieldDescription>
            )}
          </Field>
          <Button type="submit" name="intent" value="change-username">
            Change Username
          </Button>
        </FieldGroup>
      </Form>
      <Form method="post" action="/sign-out" className="mt-6">
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </Form>
      <DeleteAccountForm
        username={user.username}
        mealCount={user.mealCount}
        refused={deletionRefused}
      />
    </AuthPage>
  );
}
