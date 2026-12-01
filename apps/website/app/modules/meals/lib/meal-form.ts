export const mealLimits = {
  name: 100,
  description: 500,
  ingredient: 200,
  step: 2000,
  ingredients: 100,
  steps: 100,
} as const;

export type Visibility = "private" | "public";

/** What the form submitted, as typed, so a rejected form can show it again. */
export interface MealFormValues {
  name: string;
  description: string;
  ingredients: string[];
  steps: string[];
  visibility: Visibility;
}

export type MealFormErrors = Partial<
  Record<"name" | "description" | "ingredients" | "steps", string>
>;

export interface ValidMeal {
  name: string;
  description: string | null;
  ingredients: string[];
  steps: string[];
  visibility: Visibility;
}

export type MealFormResult =
  | { ok: true; meal: ValidMeal }
  | { ok: false; errors: MealFormErrors; values: MealFormValues };

function texts(form: FormData, name: string) {
  return form.getAll(name).filter((value): value is string => typeof value === "string");
}

export function readMealForm(form: FormData): MealFormValues {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    name: text("name"),
    description: text("description"),
    ingredients: texts(form, "ingredient"),
    steps: texts(form, "step"),
    // Anything but an explicit "public" keeps the Meal private, so publishing is deliberate.
    visibility: form.get("visibility") === "public" ? "public" : "private",
  };
}

function nonEmptyRows(rows: string[]) {
  return rows.map((row) => row.trim()).filter((row) => row !== "");
}

function rowsError(rows: string[], noun: string, maxRows: number, maxLength: number) {
  if (rows.length > maxRows) return `At most ${maxRows} ${noun}s.`;
  if (rows.some((row) => row.length > maxLength))
    return `Each ${noun} can be at most ${maxLength} characters.`;
  return undefined;
}

export function validateMealForm(values: MealFormValues): MealFormResult {
  const name = values.name.trim();
  const description = values.description.trim();
  const ingredients = nonEmptyRows(values.ingredients);
  const steps = nonEmptyRows(values.steps);

  const errors: MealFormErrors = {};
  if (name === "") errors.name = "Give the Meal a name.";
  else if (name.length > mealLimits.name)
    errors.name = `The name can be at most ${mealLimits.name} characters.`;
  if (description.length > mealLimits.description)
    errors.description = `The description can be at most ${mealLimits.description} characters.`;
  errors.ingredients =
    ingredients.length === 0
      ? "Add at least one Ingredient."
      : rowsError(ingredients, "Ingredient", mealLimits.ingredients, mealLimits.ingredient);
  errors.steps = rowsError(steps, "Step", mealLimits.steps, mealLimits.step);

  const messages = Object.fromEntries(
    Object.entries(errors).filter(([, message]) => message !== undefined),
  );
  if (Object.keys(messages).length > 0) return { ok: false, errors: messages, values };
  return {
    ok: true,
    meal: {
      name,
      description: description === "" ? null : description,
      ingredients,
      steps,
      visibility: values.visibility,
    },
  };
}
