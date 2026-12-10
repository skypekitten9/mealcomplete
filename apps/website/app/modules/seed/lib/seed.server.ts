import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { ingredient, meal, step, user } from "~/db/schema";
import { fakeUserId } from "~/modules/auth/index.server";
import { type SeededEmail, seededUsers } from "./seeded-users";

interface SeededMeal {
  name: string;
  description: string | null;
  visibility: "private" | "public";
  ingredients: string[];
  steps: string[];
}

const seededMeals: Partial<Record<SeededEmail, SeededMeal[]>> = {
  "cook@example.com": [
    {
      name: "Red lentil soup",
      description: "A thick red lentil soup with cumin and lemon.",
      visibility: "public",
      ingredients: ["200 g red lentils", "1 onion, chopped", "1 tsp cumin", "1 lemon"],
      steps: [
        "Soften the onion with the cumin.",
        "Add the lentils and 1 l water, simmer 20 minutes.",
        "Blend and squeeze in the lemon.",
      ],
    },
    {
      name: "Secret pancakes",
      description: null,
      visibility: "private",
      ingredients: ["2 eggs", "250 ml milk", "120 g flour"],
      steps: ["Whisk everything into a smooth batter.", "Fry thin pancakes in a hot pan."],
    },
  ],
};

export async function seed(d1: D1Database) {
  const db = drizzle(d1);
  const users = seededUsers.map(({ email, username, isAdmin }) => ({
    id: fakeUserId(email),
    username,
    isAdmin,
  }));
  const ids = users.map(({ id }) => id);
  const rows = users.flatMap(({ username, ...user }) =>
    username === null ? [] : [{ ...user, username }],
  );
  await db.batch([db.delete(user).where(inArray(user.id, ids)), db.insert(user).values(rows)]);

  for (const [email, meals] of Object.entries(seededMeals)) {
    for (const { ingredients, steps, ...fields } of meals) {
      const created = await db
        .insert(meal)
        .values({ ...fields, createdBy: fakeUserId(email) })
        .returning({ id: meal.id })
        .get();
      const listRows = (texts: string[]) =>
        texts.map((text, index) => ({ mealId: created.id, position: index + 1, text }));
      await db.batch([
        db.insert(ingredient).values(listRows(ingredients)),
        db.insert(step).values(listRows(steps)),
      ]);
    }
  }
}
