// PROTOTYPE (#24): throwaway in-memory store for the User-created Meals flow. Nothing persists.
import { useState } from "react";

export type Visibility = "private" | "public";

export type ProtoMeal = {
  id: number;
  name: string;
  description: string | null;
  ingredients: string[];
  steps: string[];
  /** Username of the creator; null means a Built-in Meal. */
  createdBy: string | null;
  visibility: Visibility;
};

export type Draft = Omit<ProtoMeal, "id" | "createdBy">;

export type Viewer = { kind: "visitor" } | { kind: "user"; username: string; isAdmin: boolean };

export const VIEWERS: Record<string, Viewer> = {
  visitor: { kind: "visitor" },
  anna: { kind: "user", username: "anna", isAdmin: false },
  bo: { kind: "user", username: "bo", isAdmin: true },
};

export const VIEWER_LABELS: Record<string, string> = {
  visitor: "Visitor (signed out)",
  anna: "anna (User)",
  bo: "bo (Admin)",
};

export function seedUserMeals(firstId: number): ProtoMeal[] {
  const meals: Omit<ProtoMeal, "id">[] = [
    {
      name: "Chia breakfast jar",
      description: "Breakfast I prep on Sunday.",
      ingredients: ["80 g rolled oats", "200 ml oat milk", "1 tbsp chia seeds", "1 banana"],
      steps: ["Mix everything in a jar.", "Leave in the fridge overnight."],
      createdBy: "anna",
      visibility: "private",
    },
    {
      name: "Red lentil soup",
      description: "Cheap, filling, freezes well.",
      ingredients: [
        "250 g red lentils",
        "1 onion",
        "2 carrots",
        "1 l vegetable stock",
        "1 tsp cumin",
      ],
      steps: [
        "Fry the onion and carrots until soft.",
        "Add the lentils, stock and cumin, then simmer for 20 minutes.",
        "Blend until smooth.",
      ],
      createdBy: "anna",
      visibility: "public",
    },
    {
      name: "Grandma's apple cake",
      description: null,
      ingredients: ["3 apples", "200 g flour", "150 g sugar", "2 eggs", "100 g butter"],
      steps: [],
      createdBy: "anna",
      visibility: "private",
    },
    {
      name: "Bean chili",
      description: "Smoky and hot.",
      ingredients: ["2 cans kidney beans", "1 can tomatoes", "1 onion", "2 tsp smoked paprika"],
      steps: ["Fry the onion.", "Add everything else and simmer for 30 minutes."],
      createdBy: "bo",
      visibility: "public",
    },
    {
      name: "Fluffy pancakes",
      description: "Saturday morning classic.",
      ingredients: ["200 g flour", "2 eggs", "300 ml milk", "1 tsp baking powder"],
      steps: ["Whisk everything into a batter.", "Fry small rounds in butter."],
      createdBy: "carl",
      visibility: "public",
    },
    {
      // Nobody in the viewer switch can ever see this one: it proves private means private.
      name: "Carl's secret curry",
      description: null,
      ingredients: ["Secret"],
      steps: [],
      createdBy: "carl",
      visibility: "private",
    },
  ];
  return meals.map((meal, index) => ({ ...meal, id: firstId + index }));
}

/** Deterministic filler so the list can be judged at ~100 Meals. */
export function seedFillerMeals(firstId: number, count: number): ProtoMeal[] {
  const adjectives = [
    "Smoky",
    "Quick",
    "Spicy",
    "Creamy",
    "Lemony",
    "Roasted",
    "Crispy",
    "Herby",
    "Garlicky",
    "Sweet",
    "Rustic",
    "Zesty",
  ];
  const dishes = [
    "tomato pasta",
    "chicken stew",
    "tofu stir-fry",
    "mushroom risotto",
    "salmon bowl",
    "veggie tacos",
    "bean burgers",
    "pumpkin soup",
    "noodle salad",
    "egg fried rice",
    "falafel wraps",
    "potato bake",
    "lamb kofta",
    "dal",
    "frittata",
  ];
  const creators = ["anna", "bo", "carl", "dana", "erik", "fatima", null];
  const descriptions = [
    null,
    "Weeknight staple.",
    "A slow Sunday dish that fills the whole flat with the smell of garlic and thyme. Makes enough for leftovers, and it tastes even better the next day.",
    "Ready in 20 minutes.",
    null,
    "My take on the version from the café around the corner, with a bit more heat and a lot more herbs than they'd dare.",
    "Kid-approved.",
  ];
  const pantry = [
    "2 cloves garlic",
    "1 onion",
    "400 g tinned chopped tomatoes",
    "Salt",
    "1 tbsp olive oil",
    "250 g dried pasta, any short shape",
    "Pepper",
    "1 bunch fresh coriander, leaves and stalks",
    "2 eggs",
    "200 ml coconut milk",
    "1 lemon",
    "300 g firm tofu, pressed and cubed",
    "Rice",
  ];
  const meals: ProtoMeal[] = [];
  for (let i = 0; i < count; i++) {
    const createdBy = creators[i % creators.length];
    const ingredientCount = 3 + (i % 6);
    meals.push({
      id: firstId + i,
      name: `${adjectives[(i * 7) % adjectives.length]} ${dishes[(i * 5) % dishes.length]}`,
      // Uneven descriptions and Ingredient lengths, so card heights differ like real Meals would.
      description: descriptions[i % descriptions.length],
      ingredients: Array.from(
        { length: ingredientCount },
        (_, n) => pantry[(i * 3 + n * 7) % pantry.length],
      ),
      steps: i % 4 === 0 ? [] : ["Prepare everything.", "Cook it.", "Serve."],
      createdBy,
      // Every fifth Meal by a User is private, so My Meals has a mix.
      visibility: createdBy !== null && i % 5 === 0 ? "private" : "public",
    });
  }
  return meals;
}

export function isOwner(meal: ProtoMeal, viewer: Viewer) {
  return viewer.kind === "user" && meal.createdBy === viewer.username;
}

export function canSee(meal: ProtoMeal, viewer: Viewer) {
  return meal.visibility === "public" || isOwner(meal, viewer);
}

/** An Admin acting on a public Meal that isn't their own. */
export function actsAsAdmin(meal: ProtoMeal, viewer: Viewer) {
  return (
    viewer.kind === "user" &&
    viewer.isAdmin &&
    meal.visibility === "public" &&
    !isOwner(meal, viewer)
  );
}

export function canEdit(meal: ProtoMeal, viewer: Viewer) {
  return isOwner(meal, viewer) || actsAsAdmin(meal, viewer);
}

/** Owners switch freely; Admins can only go public → private, and never on a Built-in Meal. */
export function canChangeVisibility(meal: ProtoMeal, viewer: Viewer) {
  if (isOwner(meal, viewer)) return true;
  return actsAsAdmin(meal, viewer) && meal.createdBy !== null;
}

export function creatorLabel(meal: ProtoMeal) {
  return meal.createdBy === null ? "Mealcomplete" : meal.createdBy;
}

export function emptyDraft(): Draft {
  // New Meals start private (#25).
  return { name: "", description: null, ingredients: [], steps: [], visibility: "private" };
}

export function useProtoStore(initial: ProtoMeal[], viewer: Viewer) {
  const [meals, setMeals] = useState(initial);
  const [notice, setNotice] = useState<string | null>(null);

  function create(draft: Draft) {
    if (viewer.kind !== "user") return null;
    const id = Math.max(0, ...meals.map((m) => m.id)) + 1;
    setMeals((current) => [...current, { ...draft, id, createdBy: viewer.username }]);
    setNotice(`Created "${draft.name}" (${draft.visibility}).`);
    return id;
  }

  function update(id: number, draft: Draft) {
    setMeals((current) => current.map((m) => (m.id === id ? { ...m, ...draft } : m)));
    setNotice(`Saved "${draft.name}".`);
  }

  function setVisibility(id: number, visibility: Visibility) {
    const meal = meals.find((m) => m.id === id);
    setMeals((current) => current.map((m) => (m.id === id ? { ...m, visibility } : m)));
    if (meal && visibility === "private" && !isOwner(meal, viewer)) {
      setNotice(`Made "${meal.name}" private. Only ${meal.createdBy} can see it now.`);
    } else if (meal) {
      setNotice(`"${meal.name}" is now ${visibility}.`);
    }
  }

  function remove(id: number) {
    const meal = meals.find((m) => m.id === id);
    setMeals((current) => current.filter((m) => m.id !== id));
    if (meal) setNotice(`Deleted "${meal.name}" permanently.`);
  }

  return {
    meals,
    visible: meals.filter((m) => canSee(m, viewer)),
    notice,
    clearNotice: () => setNotice(null),
    create,
    update,
    setVisibility,
    remove,
  };
}

export type ProtoStore = ReturnType<typeof useProtoStore>;

/** Which screen the flow is on. Variants interpret it however their structure needs. */
export type Screen =
  | { kind: "list"; tab?: string }
  | { kind: "meal"; id: number }
  | { kind: "edit"; id: number }
  | { kind: "new" };

export type VariantProps = {
  store: ProtoStore;
  viewer: Viewer;
  screen: Screen;
  go: (screen: Screen) => void;
  signIn: () => void;
};
