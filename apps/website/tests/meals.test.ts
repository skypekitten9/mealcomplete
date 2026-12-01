import { describe, expect, it } from "vite-plus/test";
import { request } from "./http";
import { insertMeal } from "./meals";
import { makeAdmin, signUp } from "./users";

function card(html: string, mealId: number) {
  return html.match(new RegExp(`<a[^>]*href="/meals/${mealId}"[^>]*>.*?</a>`, "s"))?.[0] ?? "";
}

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ");
}

describe("Built-in Meals", () => {
  it("show by Mealcomplete on their cards", async () => {
    const html = await (await request("/meals")).text();

    for (const id of [1, 2, 3, 4]) {
      expect(card(html, id)).toContain("by Mealcomplete");
    }
  });

  it("show by Mealcomplete on their Meal page", async () => {
    const html = await (await request("/meals/3")).text();

    expect(html).toContain("by Mealcomplete");
  });
});

describe("a User's Meals", () => {
  it("show by you to their owner, on the card and on the Meal page", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await insertMeal({
      ownerEmail: "anna@example.com",
      name: "Lentil soup",
      visibility: "public",
    });

    expect(text(card(await (await anna.request("/meals")).text(), id))).toContain("by you");
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toContain("by you");
  });

  it("show by <Username> to everyone else when public", async () => {
    await signUp("anna@example.com", "Anna");
    const id = await insertMeal({
      ownerEmail: "anna@example.com",
      name: "Lentil soup",
      visibility: "public",
    });
    const bo = await signUp("bo@example.com", "Bobby");

    for (const html of [
      await (await request("/meals")).text(),
      await (await bo.request("/meals")).text(),
    ]) {
      expect(text(card(html, id))).toContain("by Anna");
    }
    expect(text(await (await request(`/meals/${id}`)).text())).toContain("by Anna");
  });
});

describe("a private Meal", () => {
  async function annasPrivateMeal() {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await insertMeal({
      ownerEmail: "anna@example.com",
      name: "Secret stew",
      visibility: "private",
    });
    return { anna, id };
  }

  it("is listed in My Meals and opens for its owner", async () => {
    const { anna, id } = await annasPrivateMeal();

    expect(await (await anna.request("/meals?tab=mine")).text()).toContain("Secret stew");
    const page = await anna.request(`/meals/${id}`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("Secret stew");
  });

  it("is hidden from the list and returns 404 to visitors", async () => {
    const { id } = await annasPrivateMeal();

    expect(await (await request("/meals")).text()).not.toContain("Secret stew");
    expect((await request(`/meals/${id}`)).status).toBe(404);
  });

  it("is hidden from the list and returns 404 to another User", async () => {
    const { id } = await annasPrivateMeal();
    const bo = await signUp("bo@example.com", "Bobby");

    expect(await (await bo.request("/meals")).text()).not.toContain("Secret stew");
    expect((await bo.request(`/meals/${id}`)).status).toBe(404);
  });

  it("is hidden from the list and returns 404 to an Admin", async () => {
    const { id } = await annasPrivateMeal();
    const admin = await signUp("admin@example.com", "Ada");
    await makeAdmin("admin@example.com");

    expect(await (await admin.request("/meals")).text()).not.toContain("Secret stew");
    expect((await admin.request(`/meals/${id}`)).status).toBe(404);
  });

  it("returns the same 404 page as a Meal that doesn't exist", async () => {
    const { id } = await annasPrivateMeal();

    // The pages differ only where they name the path asked for.
    const withoutPath = (html: string, path: string) =>
      html.replaceAll(encodeURIComponent(path), "PATH").replaceAll(path, "PATH");
    const hidden = await request(`/meals/${id}`);
    const missing = await request("/meals/999");

    expect(hidden.status).toBe(404);
    expect(withoutPath(await hidden.text(), `/meals/${id}`)).toBe(
      withoutPath(await missing.text(), "/meals/999"),
    );
  });
});
