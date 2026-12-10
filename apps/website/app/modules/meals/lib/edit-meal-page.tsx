import { AdminNotice } from "./admin-notice";
import type { MealFormErrors, MealFormValues } from "./meal-form";
import { MealEditor } from "./meal-editor";

export function EditMealPage({
  meal,
  username,
  rejected,
}: {
  meal: {
    id: number;
    name: string;
    values: MealFormValues;
    chooseVisibility: boolean;
    editingAsAdmin: boolean;
  };
  username: string;
  rejected?: { errors: MealFormErrors; values: MealFormValues };
}) {
  return (
    <MealEditor
      key={rejected ? JSON.stringify(rejected.values) : "saved"}
      title={`Edit ${meal.name}`}
      breadcrumb={meal.name}
      initial={rejected?.values ?? meal.values}
      errors={rejected?.errors}
      submitLabel="Save changes"
      cancelTo={`/meals/${meal.id}`}
      visibilityFor={meal.chooseVisibility ? username : undefined}
    >
      {meal.editingAsAdmin && (
        <AdminNotice>
          You're editing as an Admin. The Meal keeps its owner and who can see it.
        </AdminNotice>
      )}
    </MealEditor>
  );
}
