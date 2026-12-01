import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Form } from "react-router";
import { AuthPage } from "./auth-page";

export function SettingsPage({ user }: { user: { username: string; isAdmin: boolean } }) {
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
      <Form method="post" action="/sign-out">
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </Form>
    </AuthPage>
  );
}
