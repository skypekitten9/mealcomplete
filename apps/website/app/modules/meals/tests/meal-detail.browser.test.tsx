import type { ComponentProps } from "react";
import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { MealDetail } from "../index";

type Meal = ComponentProps<typeof MealDetail>["meal"];

const porridge: Meal = {
  id: 1,
  name: "Porridge",
  description: null,
  creator: { kind: "built-in" },
  visibility: "public",
  can: {
    edit: false,
    changeVisibilityTo: null,
    delete: false,
    chooseVisibilityOnEdit: false,
    adminBanner: null,
    seeVisibility: false,
  },
  ingredients: ["50 g oats", "300 ml milk"],
  recipe: { steps: ["Bring the oats and milk to the boil.", "Simmer for 5 minutes."] },
};

const omelette: Meal = {
  id: 2,
  name: "Omelette",
  description: null,
  creator: { kind: "built-in" },
  visibility: "public",
  can: {
    edit: false,
    changeVisibilityTo: null,
    delete: false,
    chooseVisibilityOnEdit: false,
    adminBanner: null,
    seeVisibility: false,
  },
  ingredients: ["3 eggs", "Knob of butter"],
  recipe: { steps: ["Beat the eggs.", "Cook them in the butter."] },
};

it("clears ticked Ingredients and Steps when it shows another Meal", async () => {
  const { rerender } = renderPage(<MealDetail meal={porridge} />);
  await page.getByRole("checkbox", { name: "50 g oats" }).click();
  await page.getByRole("button", { name: /Simmer for 5 minutes/ }).click();
  await expect.element(page.getByRole("checkbox", { name: "50 g oats" })).toBeChecked();
  await expect
    .element(page.getByRole("button", { name: /Simmer for 5 minutes/ }))
    .toHaveAttribute("aria-pressed", "true");

  rerender(<MealDetail meal={omelette} />);

  await expect.element(page.getByRole("heading", { name: "Omelette", level: 1 })).toBeVisible();
  for (const checkbox of page.getByRole("checkbox").all()) {
    await expect.element(checkbox).not.toBeChecked();
  }
  for (const step of page.getByRole("listitem").getByRole("button").all()) {
    await expect.element(step).toHaveAttribute("aria-pressed", "false");
  }
  await expect.element(page.getByText("0 / 2")).toBeVisible();
});
