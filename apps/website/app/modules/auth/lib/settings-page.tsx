import { Button } from "@workspace/ui/components/button";
import { Field, FieldDescription, FieldError } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { PageHeader } from "@workspace/ui/components/page-header";
import { cn } from "@workspace/ui/lib/utils";
import type { ReactNode } from "react";
import { Form } from "react-router";
import { DeleteAccountForm } from "./delete-account-form";
import type { DeletionRefusal } from "./deletion-refusal";
import { usernameRejectionMessages, type UsernameRejection } from "./username-messages";

export function SettingsPage({
  user,
  rejected,
  deletionRefused,
}: {
  user: { username: string; mealCount: number };
  rejected?: { reason: UsernameRejection; username: string };
  deletionRefused?: DeletionRefusal;
}) {
  const meals = user.mealCount === 1 ? "1 Meal" : `${user.mealCount} Meals`;
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsRow title="Username" description="Shown on the Meals you share.">
        <Form method="post" className="flex flex-col gap-4">
          <Field data-invalid={rejected ? true : undefined}>
            <Input
              name="username"
              required
              aria-label="Username"
              defaultValue={rejected?.username ?? user.username}
              aria-invalid={rejected ? true : undefined}
              className="max-w-sm"
            />
            {rejected ? (
              <FieldError>{usernameRejectionMessages[rejected.reason]}</FieldError>
            ) : (
              <FieldDescription>3 to 30 letters, digits, _ or .</FieldDescription>
            )}
          </Field>
          <Button type="submit" name="intent" value="change-username" className="self-start">
            Change Username
          </Button>
        </Form>
      </SettingsRow>
      <SettingsRow
        title="Delete account"
        description={`This permanently deletes your account and your ${meals}. There's no undo. Type your Username, ${user.username}, to confirm.`}
        danger
      >
        <DeleteAccountForm username={user.username} refused={deletionRefused} />
      </SettingsRow>
    </>
  );
}

function SettingsRow({
  title,
  description,
  danger = false,
  children,
}: {
  title: string;
  description: string;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t py-8 first-of-type:border-t-0 first-of-type:pt-0 md:grid-cols-[16rem_1fr] md:gap-10">
      <div>
        <h2 className={cn("font-heading text-lg font-medium", danger && "text-destructive")}>
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}
