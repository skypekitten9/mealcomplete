import { expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { AccountMenu } from "../index";

const anna = { kind: "user", username: "Anna" } as const;

it("opens to show who is signed in, Settings and Sign out", async () => {
  renderPage(<AccountMenu collapsed={false} />, { account: anna });

  await page.getByRole("button", { name: "Anna" }).click();

  const menu = page.getByRole("menu");
  await expect.element(menu.getByText("Signed in as Anna")).toBeVisible();
  await expect
    .element(menu.getByRole("menuitem", { name: "Settings" }))
    .toHaveAttribute("href", "/settings");
  await expect.element(menu.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
});

it("signs the User out from the menu", async () => {
  renderPage(<AccountMenu collapsed={false} />, { account: anna });

  await page.getByRole("button", { name: "Anna" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();

  await expect.element(page.getByRole("link", { name: "Sign in" })).toBeVisible();
});

it("still opens when collapsed to its icon", async () => {
  renderPage(<AccountMenu collapsed />, { account: anna });

  await page.getByRole("button", { name: "Anna" }).click();

  await expect.element(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();
});
