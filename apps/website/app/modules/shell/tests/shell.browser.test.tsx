import { afterEach, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { Shell } from "../index";

const sidebarCookie = "sidebar_state";

async function sidebarStateCookie() {
  return (await cookieStore.get(sidebarCookie))?.value;
}

function mealsLinkWidth() {
  return page.getByRole("link", { name: "Meals" }).element().getBoundingClientRect().width;
}

afterEach(async () => {
  await cookieStore.delete(sidebarCookie);
});

it("collapses the sidebar to icons and expands it again, remembering the choice", async () => {
  await page.viewport(1280, 800);
  renderPage(<Shell sidebarOpen />);
  const toggle = page.getByRole("button", { name: "Toggle Sidebar" });
  await expect.element(page.getByRole("link", { name: "Meals" })).toBeVisible();
  expect(mealsLinkWidth()).toBeGreaterThan(100);

  await toggle.click();

  await expect.poll(mealsLinkWidth).toBeLessThan(40);
  expect(await sidebarStateCookie()).toBe("false");

  await toggle.click();

  await expect.poll(mealsLinkWidth).toBeGreaterThan(100);
  expect(await sidebarStateCookie()).toBe("true");
});

it("starts collapsed when the sidebar was left collapsed", async () => {
  await page.viewport(1280, 800);
  renderPage(<Shell sidebarOpen={false} />);

  await expect.poll(mealsLinkWidth).toBeLessThan(40);
});

it("opens the sidebar as a slide-out panel on a phone", async () => {
  await page.viewport(390, 800);
  renderPage(<Shell sidebarOpen />);
  await expect.element(page.getByRole("link", { name: "Meals" })).not.toBeInTheDocument();

  await page.getByRole("button", { name: "Toggle Sidebar" }).click();

  await expect.element(page.getByRole("dialog").getByRole("link", { name: "Meals" })).toBeVisible();
});

it("closes the slide-out panel when you pick a destination", async () => {
  await page.viewport(390, 800);
  renderPage(<Shell sidebarOpen />, { account: { kind: "user", username: "Anna" } });

  await page.getByRole("button", { name: "Toggle Sidebar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Anna" }).click();
  await page.getByRole("menuitem", { name: "Settings" }).click();

  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

it("names the coming-soon Meal Plans entry in a tooltip when collapsed", async () => {
  await page.viewport(1280, 800);
  renderPage(<Shell sidebarOpen={false} />);

  await page.getByRole("button", { name: "Meal Plans" }).hover();

  await expect.element(page.getByText("Meal Plans (soon)")).toBeVisible();
});
