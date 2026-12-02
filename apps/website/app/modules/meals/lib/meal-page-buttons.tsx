import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog";
import { Button } from "@workspace/ui/components/button";
import { GlobeIcon, LockIcon, Trash2Icon } from "lucide-react";
import { Form } from "react-router";
import type { Visibility } from "./meal-form";

export function VisibilityButton({ to }: { to: Visibility }) {
  return (
    <Form method="post">
      <Button type="submit" variant="outline" size="sm" name="intent" value={`make-${to}`}>
        {to === "public" ? (
          <>
            <GlobeIcon data-icon="inline-start" />
            Make public
          </>
        ) : (
          <>
            <LockIcon data-icon="inline-start" />
            Make private
          </>
        )}
      </Button>
    </Form>
  );
}

export function DeleteButton({
  mealName,
  verb = "Delete",
}: {
  mealName: string;
  verb?: "Delete" | "Remove";
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button variant="destructive" size="sm" />}>
        <Trash2Icon data-icon="inline-start" />
        {verb}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {verb} “{mealName}” for good?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Its Ingredients and Recipe go with it. There’s no undo.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <Form method="post">
            <AlertDialogAction type="submit" variant="destructive" name="intent" value="delete">
              Yes, {verb.toLowerCase()}
            </AlertDialogAction>
          </Form>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
