import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const meal = sqliteTable("meal", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
});

// Ingredients are free-text lines for now. Structured data (quantity, unit, food data) will be
// added as new columns, so migrations stay compatible with the live code.
export const ingredient = sqliteTable(
  "ingredient",
  {
    id: integer("id").primaryKey(),
    mealId: integer("meal_id")
      .notNull()
      .references(() => meal.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
  },
  (table) => [uniqueIndex("ingredient_meal_position").on(table.mealId, table.position)],
);

// Recipes have no table: see hasRecipe in app/modules/meals/lib/recipe.ts.
export const step = sqliteTable(
  "step",
  {
    id: integer("id").primaryKey(),
    mealId: integer("meal_id")
      .notNull()
      .references(() => meal.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    text: text("text").notNull(),
  },
  (table) => [uniqueIndex("step_meal_position").on(table.mealId, table.position)],
);
