import type { MealFormErrors, MealFormValues } from "./meal-form";
import { MealEditor } from "./meal-editor";

export function EditMealPage({
  meal,
  username,
  rejected,
}: {
  meal: { id: number; name: string; values: MealFormValues };
  username: string;
  rejected?: { errors: MealFormErrors; values: MealFormValues };
}) {
  return (
    <MealEditor
      // Remounts the form with what was sent back, so a rejected form shows what was typed.
      key={rejected ? JSON.stringify(rejected.values) : "saved"}
      title={`Edit ${meal.name}`}
      breadcrumb={meal.name}
      initial={rejected?.values ?? meal.values}
      errors={rejected?.errors}
      submitLabel="Save changes"
      cancelTo={`/meals/${meal.id}`}
      visibilityFor={username}
    />
  );
}
