import { AdminNotice } from "./admin-notice";
import type { MealFormErrors, MealFormValues } from "./meal-form";
import { MealEditor } from "./meal-editor";

export function EditMealPage({
  meal,
  username,
  rejected,
}: {
  meal: { id: number; name: string; values: MealFormValues; asAdmin: boolean };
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
      // An Admin's save keeps the Meal's visibility, so they get no choice to make.
      visibilityFor={meal.asAdmin ? undefined : username}
    >
      {meal.asAdmin && (
        <AdminNotice>
          You're editing as an Admin. The Meal keeps its owner and who can see it.
        </AdminNotice>
      )}
    </MealEditor>
  );
}
