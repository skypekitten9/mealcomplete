import { Button } from "@workspace/ui/components/button";
import { PencilIcon } from "lucide-react";
import { Link } from "react-router";
import type { Meal } from "./find-meal.server";
import { DeleteButton, VisibilityButton } from "./meal-page-buttons";

export function MealToolbar({ meal }: { meal: Pick<Meal, "id" | "name" | "can"> }) {
  const { edit, changeVisibilityTo, delete: mayDelete } = meal.can;
  if (!edit && !changeVisibilityTo && !mayDelete) return null;
  return (
    <div className="float-right ml-4 flex gap-2">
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
    </div>
  );
}
