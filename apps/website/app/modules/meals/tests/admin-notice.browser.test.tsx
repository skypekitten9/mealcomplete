import type { ComponentProps } from "react";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { renderPage } from "../../../../tests/browser/render-page";
import { EditMealPage } from "../index";

type Meal = ComponentProps<typeof EditMealPage>["meal"];

const someoneElsesMeal: Meal = {
  id: 1,
  name: "Porridge",
  values: {
    name: "Porridge",
    description: "",
    ingredients: ["50 g oats"],
    steps: ["Simmer for 5 minutes."],
    visibility: "public",
  },
  chooseVisibility: false,
  editingAsAdmin: true,
};

type Rgb = [number, number, number];

function toRgb(color: string): Rgb {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function hue([r, g, b]: Rgb) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return NaN;
  if (max === r) return (60 * ((g - b) / delta) + 360) % 360;
  if (max === g) return 60 * ((b - r) / delta + 2);
  return 60 * ((r - g) / delta + 4);
}

async function noticeColors() {
  const note = page.getByRole("note");
  await expect.element(note).toBeVisible();
  const style = getComputedStyle(note.element());
  return { background: toRgb(style.backgroundColor), text: toRgb(style.color) };
}

afterEach(() => {
  document.documentElement.classList.remove("dark");
});

describe.each(["light", "dark"] as const)("the Admin notice in the %s theme", (theme) => {
  it("is yellow, like in the other theme, and its text meets WCAG AA", async () => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    renderPage(<EditMealPage meal={someoneElsesMeal} username="Ada_Admin" />);

    const { background, text } = await noticeColors();

    expect(hue(background)).toBeGreaterThanOrEqual(40);
    expect(hue(background)).toBeLessThanOrEqual(65);
    expect(hue(text)).toBeGreaterThanOrEqual(40);
    expect(hue(text)).toBeLessThanOrEqual(65);
    expect(contrast(background, text)).toBeGreaterThanOrEqual(4.5);
  });
});
