import { Button } from "@workspace/ui/components/button";
import { PencilIcon } from "lucide-react";
import { Link } from "react-router";
import type { Meal } from "./find-meal.server";

export function MealToolbar({ meal }: { meal: Pick<Meal, "id" | "can"> }) {
  if (!meal.can.edit) return null;
  return (
    <div className="float-right ml-4 flex gap-2">
      <Button
        variant="outline"
        size="sm"
        render={<Link to={`/meals/${meal.id}/edit`} />}
        nativeButton={false}
      >
        <PencilIcon data-icon="inline-start" />
        Edit
      </Button>
    </div>
  );
}
