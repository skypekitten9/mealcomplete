import type { MealFormErrors, MealFormValues } from "./meal-form";
import { MealEditor } from "./meal-editor";

const blank: MealFormValues = {
  name: "",
  description: "",
  ingredients: [],
  steps: [],
  visibility: "private",
};

export function NewMealPage({
  username,
  rejected,
}: {
  username: string;
  rejected?: { errors: MealFormErrors; values: MealFormValues };
}) {
  return (
    <MealEditor
      key={rejected ? JSON.stringify(rejected.values) : "blank"}
      title="New Meal"
      initial={rejected?.values ?? blank}
      errors={rejected?.errors}
      submitLabel="Create Meal"
      cancelTo="/meals"
      visibilityFor={username}
    />
  );
}
