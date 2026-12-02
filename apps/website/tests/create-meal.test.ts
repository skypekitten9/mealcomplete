import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, postForm, request } from "./http";
import { createMeal, type MealInput, mealForm } from "./meals";
import { makeAdmin, signUp } from "./users";

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
}

describe("the New Meal page", () => {
  it("is linked from the top of the Meal list for visitors and Users alike", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    for (const response of [await request("/meals"), await anna.request("/meals")]) {
      const html = await response.text();
      expect(html).toMatch(/<a[^>]*href="\/meals\/new"[^>]*>.*?New Meal.*?<\/a>/s);
      expect(html.indexOf('href="/meals/new"')).toBeLessThan(html.indexOf('href="/meals/1"'));
    }
  });

  it("sends a visitor to sign in, and back to the form afterwards", async () => {
    const response = await request("/meals/new");
    expect(expectRedirect(response)).toBe("/sign-in?returnTo=%2Fmeals%2Fnew");

    const anna = await signUp("anna@example.com", "Anna");
    const signedIn = await anna.postForm("/sign-in?returnTo=%2Fmeals%2Fnew", {
      email: "anna@example.com",
    });
    expect(expectRedirect(signedIn)).toBe("/meals/new");
    expect((await anna.request("/meals/new")).status).toBe(200);
  });

  it("refuses a visitor's form post, creating nothing", async () => {
    const response = await postForm(
      "/meals/new",
      mealForm({ name: "Sneaky soup", ingredients: ["water"], visibility: "public" }),
    );

    expect(expectRedirect(response)).toMatch(/^\/sign-in\?/);
    expect(await (await request("/meals")).text()).not.toContain("Sneaky soup");
  });

  it("offers Private, chosen, and Public shown with the User's Username", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const html = await (await anna.request("/meals/new")).text();

    const checked = html
      .match(/<input[^>]*name="visibility"[^>]*>/g)
      ?.filter((tag) => tag.includes("checked"));
    expect(checked).toEqual([expect.stringContaining(`value="private"`)]);
    expect(text(html)).toContain("Everyone, shown as “by Anna”.");
  });
});

describe("creating a Meal", () => {
  it("shows a one-time notice on the Meal page it lands on", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Red lentil soup", ingredients: ["lentils"] });

    // The notice reaches the page in the root loader's data, which Sonner shows after hydration.
    const notice = String.raw`Created \\\"Red lentil soup\\\" (private).`;
    expect(await (await anna.request(`/meals/${id}`)).text()).toContain(notice);
    expect(await (await anna.request(`/meals/${id}`)).text()).not.toContain(notice);
  });

  it("lands the creator on the new Meal's page, with its Ingredients and Steps in order", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const response = await anna.postForm(
      "/meals/new",
      mealForm({
        name: "Red lentil soup",
        description: "Warming and quick.",
        ingredients: ["200 g red lentils", "1 onion", "1 l stock"],
        steps: ["Fry the onion.", "Add the lentils and stock, simmer 20 minutes."],
      }),
    );

    const location = expectRedirect(response);
    expect(location).toMatch(/^\/meals\/\d+$/);
    const page = text(await (await anna.request(location)).text());
    expect(page).toContain("Red lentil soup");
    expect(page).toContain("Warming and quick.");
    expect(page).toMatch(/200 g red lentils.*1 onion.*1 l stock/);
    expect(page).toMatch(/Fry the onion\..*Add the lentils and stock, simmer 20 minutes\./);
  });

  it("makes it private by default, owned by the creator", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Secret stew", ingredients: ["1 secret"] });

    const page = text(await (await anna.request(`/meals/${id}`)).text());
    expect(page).toContain("by you");
    expect(page).toContain("Private");

    const bo = await signUp("bo@example.com", "Bobby");
    const admin = await signUp("admin@example.com", "Ada");
    await makeAdmin("admin@example.com");
    for (const someoneElse of [bo, admin]) {
      expect((await someoneElse.request(`/meals/${id}`)).status).toBe(404);
    }
    expect((await request(`/meals/${id}`)).status).toBe(404);
  });

  it("makes it public when Public is chosen, shown by the creator's Username", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Lentil soup",
      ingredients: ["lentils"],
      visibility: "public",
    });

    expect(text(await (await anna.request(`/meals/${id}`)).text())).toMatch(/by you.*Public/);
    const visitorPage = text(await (await request(`/meals/${id}`)).text());
    expect(visitorPage).toContain("by Anna");
    expect(visitorPage).not.toContain("Public");
  });

  it("trims text and drops empty Ingredient and Step rows", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "  Pancakes  ",
      description: "   ",
      ingredients: ["", "  flour ", "   ", "milk", ""],
      steps: ["  ", "Whisk.", ""],
    });

    const html = await (await anna.request(`/meals/${id}`)).text();
    expect(html).toContain("<title>Pancakes</title>");
    expect(text(html)).toMatch(/Ingredients 0 \/ 2 flour milk 1 Whisk\. /);
    // A blank description is no description: the by-line follows the name directly.
    expect(text(html)).toContain("Pancakes by you");
  });

  it("gives a Meal with no Steps no Recipe yet", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Toast", ingredients: ["bread"], steps: ["", " "] });

    const page = text(await (await anna.request(`/meals/${id}`)).text());
    expect(page).toContain("This Meal doesn't have a Recipe yet.");
  });

  describe("rejects a form", () => {
    async function rejected(meal: MealInput) {
      const anna = await signUp("anna@example.com", "Anna");
      const response = await anna.postForm("/meals/new", mealForm(meal));
      const html = await response.text();
      const list = await (await anna.request("/meals")).text();
      return { status: response.status, html, page: text(html), list };
    }

    it("without a name or a non-empty Ingredient, keeping what was typed", async () => {
      const { status, html, page, list } = await rejected({
        name: "   ",
        description: "Kept description",
        ingredients: ["", "  "],
        steps: ["Kept step"],
        visibility: "public",
      });

      expect(status).toBe(400);
      expect(page).toContain("Give the Meal a name.");
      expect(page).toContain("Add at least one Ingredient.");
      expect(html).toContain('value="Kept description"');
      expect(html).toMatch(/<textarea[^>]*name="step"[^>]*>Kept step<\/textarea>/);
      const checked = html
        .match(/<input[^>]*name="visibility"[^>]*>/g)
        ?.filter((tag) => tag.includes("checked"));
      expect(checked).toEqual([expect.stringContaining(`value="public"`)]);
      expect(list).not.toContain("Kept description");
    });

    it("over the length limits, saying which field", async () => {
      const { status, html, page } = await rejected({
        name: "n".repeat(101),
        description: "d".repeat(501),
        ingredients: ["i".repeat(201)],
        steps: ["s".repeat(2001)],
      });

      expect(status).toBe(400);
      expect(page).toContain("The name can be at most 100 characters.");
      expect(page).toContain("The description can be at most 500 characters.");
      expect(page).toContain("Each Ingredient can be at most 200 characters.");
      expect(page).toContain("Each Step can be at most 2000 characters.");
      expect(html).toContain(`value="${"n".repeat(101)}"`);
    });

    it("with more than 100 Ingredients or Steps", async () => {
      const many = (prefix: string) => Array.from({ length: 101 }, (_, i) => `${prefix} ${i}`);
      const { status, page } = await rejected({
        name: "Feast",
        ingredients: many("ingredient"),
        steps: many("step"),
      });

      expect(status).toBe(400);
      expect(page).toContain("At most 100 Ingredients.");
      expect(page).toContain("At most 100 Steps.");
    });
  });

  it("accepts text right at the limits", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const many = (text: string) => Array.from({ length: 100 }, () => text);
    const id = await createMeal(anna, {
      name: "n".repeat(100),
      description: "d".repeat(500),
      ingredients: many("i".repeat(200)),
      steps: many("s".repeat(2000)),
    });

    const page = text(await (await anna.request(`/meals/${id}`)).text());
    expect(page).toContain("0 / 100");
  });

  it("treats any visibility but public as private", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Secret stew",
      ingredients: ["1 secret"],
      visibility: "everyone" as "public",
    });

    expect((await request(`/meals/${id}`)).status).toBe(404);
  });
});
