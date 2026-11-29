// A Meal has a Recipe exactly when it has at least one Step, so Recipes have no table.
export function hasRecipe(stepCount: number) {
  return stepCount > 0;
}
