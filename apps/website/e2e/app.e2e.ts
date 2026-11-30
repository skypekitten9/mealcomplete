import { expect, test } from "@playwright/test";

test("goes from the home page to a Meal by following links, without console errors", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await expect(page.getByText("Plan meals that cover everything you need")).toBeVisible();

  await page.getByRole("link", { name: "Browse Meals" }).click();
  await expect(page).toHaveURL("/meals");
  await expect(page.getByRole("heading", { name: "Meals", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Chickpea curry/ })).toBeVisible();

  await page.getByRole("link", { name: /Spaghetti bolognese/ }).click();
  await expect(page).toHaveURL("/meals/3");
  await expect(page.getByRole("heading", { name: "Spaghetti bolognese", level: 1 })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "400 g spaghetti" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Soften the onion/ })).toBeVisible();

  expect(errors).toEqual([]);
});
