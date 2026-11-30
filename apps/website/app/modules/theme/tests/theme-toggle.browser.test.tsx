import { expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { ThemeToggle } from "../index";

it("keeps showing the theme the user chose once it is saved", async () => {
  renderPage(<ThemeToggle />, { theme: "light" });

  await page.getByRole("button", { name: "Theme: Light" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  // The label follows the pending choice at once. The menu's close animation outlasts the save, so
  // once it is gone the label shows the theme the root loader read back.
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("menu")).not.toBeInTheDocument();

  await expect.element(page.getByRole("button", { name: "Theme: Dark" })).toBeVisible();
});
