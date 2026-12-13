import { Button } from "@workspace/ui/components/button";
import { PencilIcon } from "lucide-react";
import { Link } from "react-router";
import { AdminNotice } from "./admin-notice";
import type { Meal } from "./find-meal.server";
import { DeleteButton, VisibilityButton } from "./meal-page-buttons";

type ToolbarMeal = Pick<Meal, "id" | "name" | "can" | "creator">;

export function mealActions(meal: ToolbarMeal) {
  if (meal.can.adminBanner) return { banner: <AdminBanner meal={meal} />, toolbar: null };
  return { banner: null, toolbar: <MealToolbar meal={meal} /> };
}

function MealToolbar({ meal }: { meal: ToolbarMeal }) {
  const { edit, changeVisibilityTo, delete: mayDelete } = meal.can;
  if (!edit && !changeVisibilityTo && !mayDelete) return null;
  return (
    <div className="flex gap-2">
      <Actions meal={meal} deleteVerb="Delete" />
    </div>
  );
}

function AdminBanner({ meal }: { meal: ToolbarMeal }) {
  return (
    <div className="mb-4">
      <AdminNotice>
        <span className="flex-1">
          {meal.creator.kind === "user"
            ? `Admin: this Meal belongs to ${meal.creator.username}. They won't be notified.`
            : "Admin: this is a Built-in Meal."}
        </span>
        <div className="flex gap-2">
          <Actions meal={meal} deleteVerb="Remove" />
        </div>
      </AdminNotice>
    </div>
  );
}

function Actions({ meal, deleteVerb }: { meal: ToolbarMeal; deleteVerb: "Delete" | "Remove" }) {
  const { edit, changeVisibilityTo, delete: mayDelete } = meal.can;
  return (
    <>
      {edit && (
        <Button
          variant="outline"
          size="sm"
          render={<Link to={`/meals/${meal.id}/edit`} />}
          nativeButton={false}
        >
          <PencilIcon data-icon="inline-start" />
          Edit
        </Button>
      )}
      {changeVisibilityTo && <VisibilityButton to={changeVisibilityTo} />}
      {mayDelete && <DeleteButton mealName={meal.name} verb={deleteVerb} />}
    </>
  );
}
