import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, postForm, request } from "./http";
import { createMeal } from "./meals";
import { signUp } from "./users";

const lentilSoup = {
  name: "Lentil soup",
  ingredients: ["red lentils", "stock"],
  steps: ["Simmer the lentils in the stock."],
};

const intents = ["make-public", "make-private", "delete"];

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
}

function intentButtons(html: string) {
  return (html.match(/<button[^>]*>/g) ?? [])
    .filter((tag) => tag.includes('name="intent"'))
    .map((tag) => /value="([^"]+)"/.exec(tag)?.[1]);
}

describe("changing a Meal's visibility", () => {
  it("lets the owner make a private Meal public, staying on its page", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { ...lentilSoup, visibility: "private" });

    const response = await anna.postForm(`/meals/${id}`, { intent: "make-public" });

    expect(expectRedirect(response)).toBe(`/meals/${id}`);
    expect((await request(`/meals/${id}`)).status).toBe(200);
    const html = await (await anna.request(`/meals/${id}`)).text();
    expect(text(html)).toContain("Public");
    expect(html).toContain(String.raw`\\\"Lentil soup\\\" is now public.`);
  });

  it("lets the owner make a public Meal private again", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { ...lentilSoup, visibility: "public" });

    const response = await anna.postForm(`/meals/${id}`, { intent: "make-private" });

    expect(expectRedirect(response)).toBe(`/meals/${id}`);
    expect((await request(`/meals/${id}`)).status).toBe(404);
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toContain("Private");
  });

  it("offers the owner the opposite of the Meal's visibility, and Delete", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { ...lentilSoup, visibility: "private" });

    expect(intentButtons(await (await anna.request(`/meals/${id}`)).text())).toEqual([
      "make-public",
    ]);
    await anna.postForm(`/meals/${id}`, { intent: "make-public" });
    const html = await (await anna.request(`/meals/${id}`)).text();
    expect(intentButtons(html)).toEqual(["make-private"]);
    // Delete opens a confirmation first, so its form only renders once the dialog is open.
    expect(text(html)).toContain("Delete");
  });
});

describe("deleting a Meal", () => {
  it("removes the Meal with its Ingredients and Steps, and lands on the list with a notice", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, lentilSoup);

    const response = await anna.postForm(`/meals/${id}`, { intent: "delete" });

    expect(expectRedirect(response)).toBe("/meals");
    const list = await (await anna.request("/meals")).text();
    expect(list).toContain(String.raw`Deleted \\\"Lentil soup\\\" permanently.`);
    expect((await anna.request(`/meals/${id}`)).status).toBe(404);
    // Orphaned rows can't be seen over HTTP, so check D1 directly.
    for (const table of ["ingredient", "step"]) {
      const row = await env.DB.prepare(`SELECT count(*) AS n FROM ${table} WHERE meal_id = ?`)
        .bind(id)
        .first<{ n: number }>();
      expect(row?.n).toBe(0);
    }
  });
});

describe("another User's Meal", () => {
  it("opens a public one without the owner's toolbar, and refuses every action with 403", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const bo = await signUp("bo@example.com", "Bodil");
    const id = await createMeal(anna, { ...lentilSoup, visibility: "public" });

    const page = await bo.request(`/meals/${id}`);
    expect(page.status).toBe(200);
    const html = await page.text();
    expect(intentButtons(html)).toEqual([]);
    expect(text(html)).not.toContain("Delete");

    for (const intent of intents) {
      expect((await bo.postForm(`/meals/${id}`, { intent })).status).toBe(403);
    }
    expect(text(await (await request(`/meals/${id}`)).text())).toContain("Lentil soup");
  });

  it("refuses every action on a private one with 404, as if it didn't exist", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const bo = await signUp("bo@example.com", "Bodil");
    const id = await createMeal(anna, { ...lentilSoup, visibility: "private" });

    for (const intent of intents) {
      expect((await bo.postForm(`/meals/${id}`, { intent })).status).toBe(404);
    }
    expect((await anna.request(`/meals/${id}`)).status).toBe(200);
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toContain("Private");
  });

  it("refuses every action on a Built-in Meal with 403", async () => {
    const bo = await signUp("bo@example.com", "Bodil");

    for (const intent of intents) {
      expect((await bo.postForm("/meals/1", { intent })).status).toBe(403);
    }
    expect((await request("/meals/1")).status).toBe(200);
  });

  it("answers a missing Meal's actions with 404", async () => {
    const bo = await signUp("bo@example.com", "Bodil");

    expect((await bo.postForm("/meals/9999", { intent: "delete" })).status).toBe(404);
  });
});

it("sends a visitor's action to sign in, changing nothing", async () => {
  const response = await postForm("/meals/1", { intent: "delete" });

  expect(expectRedirect(response)).toMatch(/^\/sign-in\?/);
  expect((await request("/meals/1")).status).toBe(200);
});

it("refuses an unknown intent with 400", async () => {
  const anna = await signUp("anna@example.com", "Anna");
  const id = await createMeal(anna, lentilSoup);

  expect((await anna.postForm(`/meals/${id}`, { intent: "explode" })).status).toBe(400);
  expect((await anna.request(`/meals/${id}`)).status).toBe(200);
});
