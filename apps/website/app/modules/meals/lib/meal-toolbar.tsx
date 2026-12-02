import { Button } from "@workspace/ui/components/button";
import { PencilIcon } from "lucide-react";
import { Link } from "react-router";
import type { Meal } from "./find-meal.server";
import { DeleteButton, VisibilityButton } from "./meal-page-buttons";

type ToolbarMeal = Pick<Meal, "id" | "name" | "can">;

export function MealToolbar({ meal }: { meal: ToolbarMeal }) {
  const { edit, changeVisibilityTo, delete: mayDelete } = meal.can;
  if (!edit && !changeVisibilityTo && !mayDelete) return null;
  return (
    <div className="float-right ml-4 flex gap-2">
      <Actions meal={meal} />
    </div>
  );
}

function Actions({ meal }: { meal: ToolbarMeal }) {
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
      {mayDelete && <DeleteButton mealName={meal.name} />}
    </>
  );
}
