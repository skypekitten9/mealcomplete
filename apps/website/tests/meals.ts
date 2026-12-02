import { env } from "cloudflare:workers";
import { type Browser, expectRedirect } from "./http";

export interface MealInput {
  name: string;
  description?: string;
  ingredients: string[];
  steps?: string[];
  visibility?: "private" | "public";
}

/** The Meal form's fields, with one `ingredient` and one `step` field per row, in order. */
export function mealForm({
  name,
  description = "",
  ingredients,
  steps = [],
  visibility,
}: MealInput) {
  const fields = new URLSearchParams({ name, description });
  for (const text of ingredients) fields.append("ingredient", text);
  for (const text of steps) fields.append("step", text);
  if (visibility) fields.set("visibility", visibility);
  return fields;
}

/** Creates a Meal through the real New Meal form action, returning its id. */
export async function createMeal(browser: Browser, meal: MealInput) {
  const response = await browser.postForm("/meals/new", mealForm(meal));
  const location = response.status === 302 ? expectRedirect(response) : "";
  const id = /^\/meals\/(\d+)$/.exec(location)?.[1];
  if (!id) throw new Error(`Creating a Meal failed with ${response.status} ${location}`);
  return Number(id);
}

// Inserts straight into the migrated schema, for Meals no form can make (or quicker setup).
// The owner must already have signed up with this email.
export async function insertMeal({
  ownerEmail,
  name,
  visibility,
  ingredients = ["1 thing"],
}: {
  ownerEmail: string;
  name: string;
  visibility: "private" | "public";
  ingredients?: string[];
}) {
  const row = await env.DB.prepare(
    "INSERT INTO meal (name, created_by, visibility, created_at) VALUES (?, ?, ?, unixepoch()) RETURNING id",
  )
    .bind(name, `user_fake_${ownerEmail}`, visibility)
    .first<{ id: number }>();
  if (!row) throw new Error("Inserting the Meal returned no id");
  await env.DB.batch(
    ingredients.map((text, position) =>
      env.DB.prepare("INSERT INTO ingredient (meal_id, position, text) VALUES (?, ?, ?)").bind(
        row.id,
        position,
        text,
      ),
    ),
  );
  return row.id;
}
