import { Button } from "@workspace/ui/components/button";
import { Form } from "react-router";
import { seededUsers } from "./seeded-users";

export function SeededUserForms({
  action,
  currentUsername,
}: {
  action?: string;
  currentUsername?: string | null;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {seededUsers.map(({ email, username, description }) => {
        const current = username !== null && username === currentUsername;
        return (
          <li key={email}>
            <Form method="post" action={action}>
              <input type="hidden" name="email" value={email} />
              <Button
                type="submit"
                variant={current ? "secondary" : "outline"}
                aria-current={current ? "true" : undefined}
                className="h-auto w-full flex-col items-start gap-0 py-2 text-left"
              >
                <span>{username ?? email}</span>
                <span className="text-xs font-normal text-muted-foreground">{description}</span>
              </Button>
            </Form>
          </li>
        );
      })}
    </ul>
  );
}
