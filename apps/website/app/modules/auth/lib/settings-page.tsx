import { Button } from "@workspace/ui/components/button";
import { Form } from "react-router";
import { AuthPage } from "./auth-page";

export function SettingsPage({ user }: { user: { username: string } }) {
  return (
    <AuthPage title="Settings" description={`Signed in as ${user.username}`}>
      <Form method="post" action="/sign-out">
        <Button type="submit" variant="outline">
          Sign out
        </Button>
      </Form>
    </AuthPage>
  );
}
