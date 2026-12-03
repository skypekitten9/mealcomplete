import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { ThemeToggle } from "../index";

it("keeps showing the theme the user chose once it is saved", async () => {
  renderPage(<ThemeToggle />);

  await page.getByRole("button", { name: "Theme: Light" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();

  await expect.element(page.getByRole("button", { name: "Theme: Dark" })).toBeVisible();
});
