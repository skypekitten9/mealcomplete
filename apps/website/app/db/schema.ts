import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/** Placeholder table that proves the Worker → D1 path. Holds no domain data. */
export const statusMessage = sqliteTable("status_message", {
  id: integer("id").primaryKey(),
  message: text("message").notNull(),
});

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

// A Meal has a Recipe exactly when it has at least one Step, so Recipes have no table.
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
