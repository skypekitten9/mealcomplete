import type { ComponentProps } from "react";
import type { EditMealPage } from "../index";

export type EditableMeal = ComponentProps<typeof EditMealPage>["meal"];

export const porridge: EditableMeal = {
  id: 1,
  name: "Porridge",
  values: {
    name: "Porridge",
    description: "",
    ingredients: ["50 g oats", "300 ml milk"],
    steps: ["Simmer for 5 minutes."],
    visibility: "private",
  },
  chooseVisibility: false,
  editingAsAdmin: false,
};
