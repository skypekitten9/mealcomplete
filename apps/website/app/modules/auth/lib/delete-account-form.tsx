import { Button } from "@workspace/ui/components/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { Form } from "react-router";
import type { DeletionRefusal } from "./deletion-refusal";

const refusalMessages: Record<DeletionRefusal, string> = {
  mismatch: "That isn't your Username.",
  failed: "Your account couldn't be deleted. Nothing was deleted, so you can try again.",
};

export function DeleteAccountForm({
  username,
  refused,
}: {
  username: string;
  refused?: DeletionRefusal;
}) {
  return (
    <Form method="post">
      <FieldGroup>
        {refused === "failed" && (
          <p role="alert" className="text-sm text-destructive">
            {refusalMessages.failed}
          </p>
        )}
        <Field data-invalid={refused === "mismatch" ? true : undefined}>
          <FieldLabel htmlFor="confirmation">Type your Username, {username}, to confirm</FieldLabel>
          <Input
            id="confirmation"
            name="confirmation"
            required
            autoComplete="off"
            className="max-w-sm"
            aria-invalid={refused === "mismatch" ? true : undefined}
          />
          {refused === "mismatch" && <FieldError>{refusalMessages.mismatch}</FieldError>}
        </Field>
        <Button
          type="submit"
          name="intent"
          value="delete-account"
          variant="destructive"
          className="self-start"
        >
          Delete account
        </Button>
      </FieldGroup>
    </Form>
  );
}
