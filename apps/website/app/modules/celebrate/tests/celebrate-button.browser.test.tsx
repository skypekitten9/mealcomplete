import confetti from "@hiseb/confetti";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { cdp, page } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { CelebrateButton } from "../index";

// Spies that call through, so the real library still draws its canvas.
vi.mock("@hiseb/confetti", { spy: true });

function emulateReducedMotion(value: "reduce" | "no-preference") {
  return cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

beforeEach(() => emulateReducedMotion("no-preference"));

afterEach(async () => {
  vi.mocked(confetti).mockClear();
  await emulateReducedMotion("no-preference");
});

it("bursts confetti from the button's centre on every click", async () => {
  renderPage(<CelebrateButton />);
  const button = page.getByRole("button", { name: "Celebrate" });
  await expect.element(button).toBeVisible();
  const { left, top, width, height } = button.element().getBoundingClientRect();
  const centre = { x: left + width / 2, y: top + height / 2 };

  await button.click();
  await expect.poll(() => vi.mocked(confetti).mock.calls).toEqual([[{ position: centre }]]);
  expect(document.querySelector("body > canvas")).not.toBeNull();

  await button.click();
  await expect.poll(() => vi.mocked(confetti)).toHaveBeenCalledTimes(2);
  expect(vi.mocked(confetti)).toHaveBeenLastCalledWith({ position: centre });
});

it("fires no confetti when the user prefers reduced motion", async () => {
  await emulateReducedMotion("reduce");
  renderPage(<CelebrateButton />);

  await page.getByRole("button", { name: "Celebrate" }).click();
  // Give the dynamic import a chance to resolve, as it would before a burst.
  await import("@hiseb/confetti");

  expect(vi.mocked(confetti)).not.toHaveBeenCalled();
});
