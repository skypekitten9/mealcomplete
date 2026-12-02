import { sql } from "drizzle-orm";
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

// The id is the WorkOS user id. Email and name stay in WorkOS (ADR-0002), so D1 holds only what
// Mealcomplete owns.
export const user = sqliteTable(
  "user",
  {
    id: text("id").primaryKey(),
    username: text("username").notNull(),
    isAdmin: integer("is_admin", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`)
      .$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex("user_username_lower").on(sql`lower(${table.username})`)],
);
