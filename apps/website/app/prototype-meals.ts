// PROTOTYPE: throwaway in-memory Meals shared by the /prototype/* routes. The real pages load from D1.

export type Meal = {
  name: string;
  description: string | null;
  ingredients: string[];
  recipe: { steps: string[] } | null;
};

export const meals: Record<string, Meal> = {
  curry: {
    name: "Chickpea curry",
    description: "A mild, creamy weeknight curry with spinach. Good with rice or flatbread.",
    ingredients: [
      "1 tbsp vegetable oil",
      "1 onion, finely chopped",
      "3 garlic cloves, crushed",
      "1 thumb of ginger, grated",
      "2 tbsp curry paste",
      "400 g tin chopped tomatoes",
      "400 ml tin coconut milk",
      "2 × 400 g tins chickpeas, drained",
      "100 g baby spinach",
      "1 lime",
      "Salt to taste",
    ],
    recipe: {
      steps: [
        "Heat the oil in a large pan over a medium heat and fry the onion for 8 minutes until soft and golden.",
        "Add the garlic and ginger and cook for 1 minute, stirring so they don't catch.",
        "Stir in the curry paste and cook for another minute until fragrant.",
        "Pour in the chopped tomatoes and coconut milk, bring to a simmer, then add the chickpeas.",
        "Simmer uncovered for 15 minutes, stirring now and then, until the sauce has thickened.",
        "Stir through the spinach until it wilts, squeeze in the lime juice and season with salt.",
      ],
    },
  },
  "no-recipe": {
    name: "Greek yoghurt bowl",
    description: null,
    ingredients: ["200 g Greek yoghurt", "1 handful of berries", "1 tbsp honey", "30 g granola"],
    recipe: null,
  },
  bolognese: {
    name: "Spaghetti bolognese",
    description: "A slow-simmered beef ragù. Makes enough to freeze half.",
    ingredients: [
      "1 tbsp olive oil",
      "1 onion, diced",
      "1 carrot, diced",
      "1 celery stick, diced",
      "2 garlic cloves, crushed",
      "500 g beef mince",
      "2 tbsp tomato purée",
      "2 × 400 g tins chopped tomatoes",
      "150 ml red wine",
      "400 g spaghetti",
      "Parmesan, to serve",
    ],
    recipe: {
      steps: [
        "Soften the onion, carrot and celery in the oil for 10 minutes.",
        "Add the garlic, then the mince, and brown it all over.",
        "Stir in the tomato purée, pour in the wine and let it bubble for 2 minutes.",
        "Add the tomatoes, cover and simmer gently for at least 45 minutes.",
        "Cook the spaghetti, toss it with the sauce and serve with Parmesan.",
      ],
    },
  },
  oats: {
    name: "Overnight oats",
    description: "Five minutes the night before, breakfast ready in the morning.",
    ingredients: [
      "50 g rolled oats",
      "150 ml milk",
      "2 tbsp Greek yoghurt",
      "1 tbsp chia seeds",
      "1 tsp maple syrup",
      "1 handful of berries",
    ],
    recipe: {
      steps: [
        "Stir the oats, milk, yoghurt, chia seeds and maple syrup together in a jar.",
        "Cover and leave in the fridge overnight.",
        "Top with berries in the morning.",
      ],
    },
  },
  "salmon-traybake": {
    name: "Salmon & veg traybake",
    description: "One tray, 30 minutes, very little washing up.",
    ingredients: [
      "2 salmon fillets",
      "300 g new potatoes, halved",
      "1 red pepper, sliced",
      "1 courgette, sliced",
      "2 tbsp olive oil",
      "1 lemon",
      "1 tsp dried oregano",
    ],
    recipe: {
      steps: [
        "Roast the potatoes in half the oil at 200 °C for 15 minutes.",
        "Add the pepper and courgette, the rest of the oil and the oregano, and toss.",
        "Lay the salmon on top with lemon slices and roast for 12–15 minutes more.",
      ],
    },
  },
  "lentil-soup": {
    name: "Red lentil soup",
    description: "Cheap, filling and freezes well.",
    ingredients: [
      "1 onion, chopped",
      "2 carrots, chopped",
      "200 g red lentils",
      "1 tsp ground cumin",
      "1.2 l vegetable stock",
      "1 lemon",
    ],
    recipe: {
      steps: [
        "Soften the onion and carrots in a little oil for 5 minutes.",
        "Add the cumin and lentils, then pour in the stock.",
        "Simmer for 20 minutes until the lentils collapse.",
        "Blend until smooth and finish with lemon juice.",
      ],
    },
  },
  "egg-fried-rice": {
    name: "Egg fried rice",
    description: "The best use for yesterday's rice.",
    ingredients: [
      "250 g cooked rice, cold",
      "2 eggs",
      "100 g frozen peas",
      "2 spring onions, sliced",
      "2 tbsp soy sauce",
      "1 tbsp sesame oil",
    ],
    recipe: null,
  },
  "chicken-wraps": {
    name: "Chicken & avocado wraps",
    description: "A quick lunch that travels well.",
    ingredients: [
      "2 tortilla wraps",
      "1 cooked chicken breast, sliced",
      "1 avocado",
      "1 handful of salad leaves",
      "2 tbsp Greek yoghurt",
      "1/2 lime",
    ],
    recipe: {
      steps: [
        "Mash the avocado with the lime juice and a pinch of salt.",
        "Spread the avocado and yoghurt over the wraps.",
        "Add the chicken and leaves, then roll up tightly.",
      ],
    },
  },
};
