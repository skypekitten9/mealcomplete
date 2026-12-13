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
  mealCount,
  refused,
  bare = false,
}: {
  username: string;
  mealCount: number;
  refused?: DeletionRefusal;
  bare?: boolean; // PROTOTYPE — drop the heading and divider when a card supplies them
}) {
  const meals = mealCount === 1 ? "1 Meal" : `${mealCount} Meals`;
  return (
    <Form method="post" className={bare ? undefined : "mt-8 border-t pt-6"}>
      <FieldGroup>
        {!bare && (
          <div>
            <h2 className="font-heading text-lg font-medium">Delete account</h2>
            <p className="text-sm text-muted-foreground">
              This permanently deletes your account and your {meals}. There's no undo.
            </p>
          </div>
        )}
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
            className={bare ? "max-w-sm" : undefined}
            aria-invalid={refused === "mismatch" ? true : undefined}
          />
          {refused === "mismatch" && <FieldError>{refusalMessages.mismatch}</FieldError>}
        </Field>
        <Button
          type="submit"
          name="intent"
          value="delete-account"
          variant="destructive"
          className={bare ? "self-start" : undefined}
        >
          Delete account
        </Button>
      </FieldGroup>
    </Form>
  );
}
