import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, postForm, request } from "./http";
import { createMeal } from "./meals";
import { changeUsername, chooseUsername, deleteAccount, signIn, signUp } from "./users";

// What a deleted account leaves behind can't be seen over HTTP, so it's read from D1. Built-in
// Meals and their rows are left out.
async function rowCounts() {
  const builtIn = "(SELECT id FROM meal WHERE created_by IS NULL)";
  return env.DB.prepare(
    `SELECT
      (SELECT count(*) FROM user) AS users,
      (SELECT count(*) FROM meal WHERE created_by IS NOT NULL) AS meals,
      (SELECT count(*) FROM ingredient WHERE meal_id NOT IN ${builtIn}) AS ingredients,
      (SELECT count(*) FROM step WHERE meal_id NOT IN ${builtIn}) AS steps`,
  ).first();
}

function text(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&#x27;", "'")
    .replace(/\s+/g, " ");
}

function accountText(html: string) {
  return html
    .match(/<a[^>]*data-account[^>]*>(.*?)<\/a>/s)?.[1]
    ?.replace(/<[^>]*>/g, "")
    .trim();
}

describe("changing the Username", () => {
  it("stays on settings and shows the new Username", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const response = await changeUsername(anna, "Annabel");

    expect(expectRedirect(response)).toBe("/settings");
    expect(accountText(await (await anna.request("/meals")).text())).toBe("Annabel");
  });

  it("shows a Change Username form holding the current Username", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const html = await (await anna.request("/settings")).text();

    expect(html).toMatch(/<input[^>]*name="username"[^>]*value="Anna"/);
    expect(html).toMatch(/<button(?=[^>]*name="intent")(?=[^>]*value="change-username")/);
  });

  it("allows changing only the capitals of your own Username", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const response = await changeUsername(anna, "ANNA");

    expect(expectRedirect(response)).toBe("/settings");
    expect(accountText(await (await anna.request("/meals")).text())).toBe("ANNA");
  });

  it("refuses a Username another User has, ignoring capitals, and keeps the old one", async () => {
    await signUp("bo@example.com", "Bo_");
    const anna = await signUp("anna@example.com", "Anna");

    const response = await changeUsername(anna, "bo_");

    expect(response.status).toBe(400);
    const html = await response.text();
    expect(html).toContain("That Username is taken.");
    expect(html).toMatch(/<input[^>]*name="username"[^>]*value="bo_"/);
    expect(accountText(await (await anna.request("/meals")).text())).toBe("Anna");
  });

  it.each([
    ["a reserved name", "Admin", "That Username is reserved."],
    ["an invalid name", "a b", "Use 3 to 30 letters, digits, _ or ."],
  ])("refuses %s with the Username step's rules", async (_, username, message) => {
    const anna = await signUp("anna@example.com", "Anna");

    const response = await changeUsername(anna, username);

    expect(response.status).toBe(400);
    expect(await response.text()).toContain(message);
  });

  it("shows the new Username on the User's public Meals at once", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Soup",
      ingredients: ["Water"],
      visibility: "public",
    });

    await changeUsername(anna, "Annabel");

    const html = text(await (await request(`/meals/${id}`)).text());
    expect(html).toContain("by Annabel");
    expect(html).not.toContain("by Anna ");
  });

  it("frees the old Username for someone else", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    await changeUsername(anna, "Annabel");
    const bo = await signIn("bo@example.com");

    const response = await chooseUsername(bo, "anna");

    expect(expectRedirect(response)).toBe("/");
  });

  it("sends a visitor to sign in", async () => {
    const response = await postForm("/settings", { intent: "change-username", username: "Anna" });

    expect(expectRedirect(response)).toBe("/sign-in?returnTo=%2Fsettings");
  });
});

describe("deleting the account", () => {
  it("warns how many Meals, private and public, will be deleted", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    await createMeal(anna, { name: "Soup", ingredients: ["Water"], visibility: "public" });
    await createMeal(anna, { name: "Stew", ingredients: ["Beans"] });

    const html = text(await (await anna.request("/settings")).text());

    expect(html).toContain("This permanently deletes your account and your 2 Meals");
  });

  it("deletes the User and all their Meals, signs them out and sends them home", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const publicMeal = await createMeal(anna, {
      name: "Soup",
      ingredients: ["Water"],
      steps: ["Boil"],
      visibility: "public",
    });
    await createMeal(anna, { name: "Stew", ingredients: ["Beans"] });

    const response = await deleteAccount(anna, "  aNNa ");

    expect(expectRedirect(response)).toBe("/");
    expect(accountText(await (await anna.request("/")).text())).toBe("Sign in");
    expect((await request(`/meals/${publicMeal}`)).status).toBe(404);
    expect(await rowCounts()).toEqual({ users: 0, meals: 0, ingredients: 0, steps: 0 });
  });

  it("lets the same email sign up again as a fresh User", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    await deleteAccount(anna, "Anna");

    const again = await signIn("anna@example.com");

    expect(expectRedirect(await again.request("/meals"))).toBe(
      "/choose-username?returnTo=%2Fmeals",
    );
  });

  it.each(["Ann", "Anna B", ""])(
    "refuses the wrong confirmation %j and keeps everything",
    async (typed) => {
      const anna = await signUp("anna@example.com", "Anna");
      const id = await createMeal(anna, { name: "Stew", ingredients: ["Beans"] });

      const response = await deleteAccount(anna, typed);

      expect(response.status).toBe(400);
      expect(text(await response.text())).toContain("That isn't your Username.");
      expect(response.headers.get("Set-Cookie")).toBeNull();
      expect((await anna.request(`/meals/${id}`)).status).toBe(200);
      expect(await rowCounts()).toEqual({ users: 1, meals: 1, ingredients: 1, steps: 0 });
    },
  );

  it("keeps everything and shows an error when deletion fails", async () => {
    const user = await signUp("delete-fails@example.com", "Unlucky");
    const id = await createMeal(user, { name: "Stew", ingredients: ["Beans"] });

    const response = await deleteAccount(user, "Unlucky");

    expect(response.status).toBe(502);
    expect(text(await response.text())).toContain("Your account couldn't be deleted.");
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect((await user.request(`/meals/${id}`)).status).toBe(200);
    expect(await rowCounts()).toEqual({ users: 1, meals: 1, ingredients: 1, steps: 0 });
  });
});
