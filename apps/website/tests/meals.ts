import { env } from "cloudflare:workers";

// Inserts straight into the migrated schema until the create ticket gives Meals a form action.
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
