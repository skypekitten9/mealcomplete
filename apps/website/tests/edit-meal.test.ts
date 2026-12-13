import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, request } from "./http";
import { createMeal, insertMeal, mealForm } from "./meals";
import { signUp } from "./users";

function editLink(html: string, id: number) {
  return html.match(new RegExp(`<a[^>]*href="/meals/${id}/edit"[^>]*>.*?</a>`, "s"))?.[0];
}

describe("the Edit link on a Meal page", () => {
  it("is shown to the Meal's owner", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Red lentil soup", ingredients: ["lentils"] });

    const html = await (await anna.request(`/meals/${id}`)).text();
    expect(editLink(html, id)).toContain("Edit");
  });

  it("is not shown on another User's public Meal, which still opens", async () => {
    await signUp("anna@example.com", "Anna");
    const id = await insertMeal({
      ownerEmail: "anna@example.com",
      name: "Soup",
      visibility: "public",
    });
    const bo = await signUp("bo@example.com", "Bobby");

    for (const viewer of [bo, { request }]) {
      const response = await viewer.request(`/meals/${id}`);
      expect(response.status).toBe(200);
      expect(editLink(await response.text(), id)).toBeUndefined();
    }
  });

  it("is not shown on a Built-in Meal", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    expect(editLink(await (await anna.request("/meals/1")).text(), 1)).toBeUndefined();
  });
});

describe("the Edit Meal page", () => {
  it("sends a visitor to sign in, and back to the edit page afterwards", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Soup", ingredients: ["water"] });

    const response = await request(`/meals/${id}/edit`);
    expect(expectRedirect(response)).toBe(`/sign-in?returnTo=%2Fmeals%2F${id}%2Fedit`);
  });

  it("fills the form with the Meal as it is, and cancels back to the Meal page", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Red lentil soup",
      description: "Warming.",
      ingredients: ["200 g lentils", "1 onion"],
      steps: ["Fry the onion.", "Simmer."],
      visibility: "public",
    });

    const response = await anna.request(`/meals/${id}/edit`);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("<title>Edit Red lentil soup</title>");
    expect(html).toMatch(/<input[^>]*name="name"[^>]*value="Red lentil soup"/);
    expect(html).toMatch(/<input[^>]*name="description"[^>]*value="Warming\."/);
    expect(html.match(/<input[^>]*name="ingredient"[^>]*>/g)).toEqual([
      expect.stringContaining('value="200 g lentils"'),
      expect.stringContaining('value="1 onion"'),
    ]);
    expect(html.match(/<textarea[^>]*name="step"[^>]*>[^<]*<\/textarea>/g)).toEqual([
      expect.stringContaining(">Fry the onion.<"),
      expect.stringContaining(">Simmer.<"),
    ]);
    const checked = html
      .match(/<input[^>]*name="visibility"[^>]*>/g)
      ?.filter((tag) => tag.includes("checked"));
    expect(checked).toEqual([expect.stringContaining(`value="public"`)]);
    expect(html).toMatch(new RegExp(`<a[^>]*href="/meals/${id}"[^>]*>Cancel</a>`));
    expect(html).toContain("Save changes");
  });
});

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
}

describe("saving an edited Meal", () => {
  it("replaces its Ingredients and Steps in form order and lands on its page with a notice", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Soup",
      ingredients: ["water", "salt"],
      steps: ["Boil.", "Season."],
    });

    const response = await anna.postForm(
      `/meals/${id}/edit`,
      mealForm({
        name: "  Lentil soup ",
        description: "Now with lentils.",
        ingredients: ["lentils", "", "salt", "water"],
        steps: ["Season.", " ", "Boil.", "Serve."],
        visibility: "public",
      }),
    );

    expect(expectRedirect(response)).toBe(`/meals/${id}`);
    const html = await (await anna.request(`/meals/${id}`)).text();
    expect(html).toContain(String.raw`Saved \\\"Lentil soup\\\".`);
    expect(text(html)).toMatch(
      /Lentil soup .*Now with lentils\. by you Public .*Ingredients 0 \/ 3 lentils salt water 1 Season\. 2 Boil\. 3 Serve\. /,
    );
    expect(text(await (await request(`/meals/${id}`)).text())).toContain("by Anna");
  });

  it("leaves a Meal without a Recipe when every Step is removed", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Toast", ingredients: ["bread"], steps: ["Toast."] });

    await anna.postForm(`/meals/${id}/edit`, mealForm({ name: "Toast", ingredients: ["bread"] }));

    const page = text(await (await anna.request(`/meals/${id}`)).text());
    expect(page).toContain("This Meal doesn't have a Recipe yet.");
    expect(page).not.toContain("Toast.");
  });

  it("can make a public Meal private again", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Soup",
      ingredients: ["water"],
      visibility: "public",
    });

    await anna.postForm(`/meals/${id}/edit`, mealForm({ name: "Soup", ingredients: ["water"] }));

    expect((await request(`/meals/${id}`)).status).toBe(404);
  });

  it("rejects an invalid form like creating does, keeping what was typed and the Meal as it was", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Soup", ingredients: ["water"] });

    const response = await anna.postForm(
      `/meals/${id}/edit`,
      mealForm({
        name: " ",
        description: "Kept description",
        ingredients: [" "],
        steps: ["s".repeat(2001)],
      }),
    );

    expect(response.status).toBe(400);
    const html = await response.text();
    expect(text(html)).toContain("Give the Meal a name.");
    expect(text(html)).toContain("Add at least one Ingredient.");
    expect(text(html)).toContain("Each Step can be at most 2000 characters.");
    expect(html).toContain('value="Kept description"');
    const page = text(await (await anna.request(`/meals/${id}`)).text());
    expect(page).toMatch(/Soup .*by you .*water/);
    expect(page).not.toContain("Kept description");
  });
});

describe("another User's Meal", () => {
  const edit = mealForm({ name: "Hijacked", ingredients: ["nothing"], visibility: "public" });

  it("is 403 to edit or save when it's public, and stays unchanged", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Soup",
      ingredients: ["water"],
      visibility: "public",
    });
    const bo = await signUp("bo@example.com", "Bobby");

    expect((await bo.request(`/meals/${id}`)).status).toBe(200);
    expect((await bo.request(`/meals/${id}/edit`)).status).toBe(403);
    expect((await bo.postForm(`/meals/${id}/edit`, edit)).status).toBe(403);
    expect(text(await (await request(`/meals/${id}`)).text())).toMatch(/Soup .*by Anna .*water/);
  });

  it("is 403 to edit or save when it's Built-in", async () => {
    const bo = await signUp("bo@example.com", "Bobby");

    expect((await bo.request("/meals/1/edit")).status).toBe(403);
    expect((await bo.postForm("/meals/1/edit", edit)).status).toBe(403);
    expect(text(await (await request("/meals/1")).text())).toContain("Chickpea curry");
  });

  it("is 404 everywhere when it's private, and stays unchanged", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Secret stew", ingredients: ["1 secret"] });
    const bo = await signUp("bo@example.com", "Bobby");

    expect((await bo.request(`/meals/${id}`)).status).toBe(404);
    expect((await bo.request(`/meals/${id}/edit`)).status).toBe(404);
    expect((await bo.postForm(`/meals/${id}/edit`, edit)).status).toBe(404);
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toMatch(
      /Secret stew .*by you Private .*1 secret/,
    );
  });

  it("is 404 to edit when the Meal doesn't exist", async () => {
    const bo = await signUp("bo@example.com", "Bobby");

    expect((await bo.request("/meals/999/edit")).status).toBe(404);
    expect((await bo.request("/meals/new/edit")).status).toBe(404);
    expect((await bo.postForm("/meals/999/edit", edit)).status).toBe(404);
  });
});
