import type { ComponentProps } from "react";
import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { EditMealPage } from "../index";

type Meal = ComponentProps<typeof EditMealPage>["meal"];

const porridge: Meal = {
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

function ingredientValues() {
  return [
    page.getByRole("textbox", { name: "Ingredient 1", exact: true }).element(),
    page.getByRole("textbox", { name: "Ingredient 2", exact: true }).element(),
  ].map((field) => (field as HTMLInputElement).value);
}

function underPointer(button: Element) {
  const box = button.getBoundingClientRect();
  return document
    .elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
    ?.closest("button");
}

it("keeps a disabled move button under the pointer but ignores its click", async () => {
  renderPage(<EditMealPage meal={porridge} username="Anna" />);
  const moveFirstUp = page.getByRole("button", { name: "Move Ingredient 1 up" });
  await expect.element(moveFirstUp).toBeDisabled();

  await moveFirstUp.hover();

  expect(underPointer(moveFirstUp.element())).toBe(moveFirstUp.element());

  await moveFirstUp.click({ force: true });

  expect(ingredientValues()).toEqual(["50 g oats", "300 ml milk"]);

  await page.getByRole("button", { name: "Move Ingredient 2 up" }).click();

  await expect.poll(ingredientValues).toEqual(["300 ml milk", "50 g oats"]);
});

it("shows a pointer on a clickable button and not-allowed on a disabled one", async () => {
  renderPage(<EditMealPage meal={porridge} username="Anna" />);
  const moveFirstUp = page.getByRole("button", { name: "Move Ingredient 1 up" });
  const moveSecondUp = page.getByRole("button", { name: "Move Ingredient 2 up" });
  await expect.element(moveFirstUp).toBeDisabled();

  expect(getComputedStyle(moveFirstUp.element()).cursor).toBe("not-allowed");
  expect(getComputedStyle(moveSecondUp.element()).cursor).toBe("pointer");
});
