// PROTOTYPE — throwaway. Three Settings layouts inside the Shell, switchable via ?settings=A|B|C.
// Sign out lives in the account menu now, so it is not on this page.
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Field, FieldDescription, FieldError, FieldLabel } from "@workspace/ui/components/field";
import { Input } from "@workspace/ui/components/input";
import { PageHeader } from "@workspace/ui/components/page-header";
import { cn } from "@workspace/ui/lib/utils";
import { TriangleAlertIcon, UserIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Form, useSearchParams } from "react-router";
import { DeleteAccountForm } from "./delete-account-form";
import type { DeletionRefusal } from "./deletion-refusal";
import { usernameRejectionMessages, type UsernameRejection } from "./username-messages";

export type SettingsProps = {
  user: { username: string; mealCount: number };
  rejected?: { reason: UsernameRejection; username: string };
  deletionRefused?: DeletionRefusal;
};

export function PrototypeSettings(props: SettingsProps) {
  const [searchParams] = useSearchParams();
  const variant = searchParams.get("settings") ?? "A";
  if (variant === "B") return <VariantB {...props} />;
  if (variant === "C") return <VariantC {...props} />;
  return <VariantA {...props} />;
}

function Header({ user }: SettingsProps) {
  return <PageHeader title="Settings" description={`Signed in as ${user.username}`} />;
}

function UsernameForm({ user, rejected, inline = false }: SettingsProps & { inline?: boolean }) {
  return (
    <Form method="post" className="flex flex-col gap-4">
      <Field data-invalid={rejected ? true : undefined}>
        {!inline && <FieldLabel htmlFor="username">Username</FieldLabel>}
        <Input
          id="username"
          name="username"
          required
          aria-label={inline ? "Username" : undefined}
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
  );
}

function deleteDescription(mealCount: number) {
  const meals = mealCount === 1 ? "1 Meal" : `${mealCount} Meals`;
  return `This permanently deletes your account and your ${meals}. There's no undo.`;
}

// ---------- A: stacked section cards (the agreed design) ----------

function VariantA(props: SettingsProps) {
  const { user, deletionRefused } = props;
  return (
    <>
      <Header {...props} />
      <div className="flex max-w-2xl flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Your Username is shown on the Meals you share.</CardDescription>
          </CardHeader>
          <CardContent>
            <UsernameForm {...props} />
          </CardContent>
        </Card>
        <Card className="ring-destructive/40 border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">Danger zone</CardTitle>
            <CardDescription>{deleteDescription(user.mealCount)}</CardDescription>
          </CardHeader>
          <CardContent>
            <DeleteAccountForm
              bare
              username={user.username}
              mealCount={user.mealCount}
              refused={deletionRefused}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

// ---------- B: two-column rows, label on the left, control on the right ----------

function Row({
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
    <section className="grid gap-4 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[16rem_1fr] md:gap-10">
      <div>
        <h2 className={cn("font-heading text-lg font-medium", danger && "text-destructive")}>
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className={cn(danger && "rounded-xl border border-destructive/40 p-4")}>{children}</div>
    </section>
  );
}

function VariantB(props: SettingsProps) {
  const { user, deletionRefused } = props;
  return (
    <>
      <Header {...props} />
      <Row title="Username" description="Shown on the Meals you share.">
        <UsernameForm {...props} inline />
      </Row>
      <Row title="Delete account" description={deleteDescription(user.mealCount)} danger>
        <DeleteAccountForm
          bare
          username={user.username}
          mealCount={user.mealCount}
          refused={deletionRefused}
        />
      </Row>
    </>
  );
}

// ---------- C: in-page sub-nav, one section at a time ----------

const sections = [
  { key: "profile", label: "Profile", Icon: UserIcon },
  { key: "danger", label: "Danger zone", Icon: TriangleAlertIcon },
] as const;

function VariantC(props: SettingsProps) {
  const { user, deletionRefused } = props;
  const [section, setSection] = useState<(typeof sections)[number]["key"]>(
    deletionRefused ? "danger" : "profile",
  );
  return (
    <>
      <Header {...props} />
      <div className="grid gap-8 md:grid-cols-[12rem_1fr]">
        <nav className="flex gap-1 md:flex-col">
          {sections.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted",
                section === key ? "bg-muted font-medium" : "text-muted-foreground",
                key === "danger" && section === key && "text-destructive",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </nav>
        <div className="max-w-xl">
          {section === "profile" ? (
            <>
              <h2 className="font-heading text-xl font-medium">Profile</h2>
              <p className="mb-6 text-sm text-muted-foreground">
                Your Username is shown on the Meals you share.
              </p>
              <UsernameForm {...props} />
            </>
          ) : (
            <>
              <h2 className="font-heading text-xl font-medium text-destructive">Danger zone</h2>
              <p className="mb-6 text-sm text-muted-foreground">
                {deleteDescription(user.mealCount)}
              </p>
              <DeleteAccountForm
                bare
                username={user.username}
                mealCount={user.mealCount}
                refused={deletionRefused}
              />
            </>
          )}
        </div>
      </div>
    </>
  );
}
