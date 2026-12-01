import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, request } from "./http";
import { insertMeal } from "./meals";
import { signUp } from "./users";

async function annaAndBo() {
  const anna = await signUp("anna@example.com", "Anna");
  const bo = await signUp("bo@example.com", "Bobby");
  await insertMeal({ ownerEmail: "anna@example.com", name: "Secret stew", visibility: "private" });
  await insertMeal({ ownerEmail: "anna@example.com", name: "Lentil soup", visibility: "public" });
  await insertMeal({ ownerEmail: "bo@example.com", name: "Plum pie", visibility: "private" });
  await insertMeal({ ownerEmail: "bo@example.com", name: "Pesto pasta", visibility: "public" });
  return { anna, bo };
}

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
}

/** The text of every link to href, in page order. */
function linkTexts(html: string, href: string) {
  const escaped = href.replace(/[?]/g, "\\?");
  return [...html.matchAll(new RegExp(`<a[^>]*href="${escaped}"[^>]*>(.*?)</a>`, "gs"))].map(
    ([, inner = ""]) => text(inner).trim(),
  );
}

function linkText(html: string, href: string) {
  return linkTexts(html, href).at(-1);
}

describe("the tabs", () => {
  it("link a User to All public Meals and to My Meals, counting every Meal they own", async () => {
    const { anna, bo } = await annaAndBo();
    await insertMeal({ ownerEmail: "anna@example.com", name: "Toast", visibility: "private" });

    for (const path of ["/meals", "/meals?tab=mine"]) {
      const html = await (await anna.request(path)).text();
      expect(html).toContain('role="tablist"');
      expect(linkText(html, "/meals")).toBe("All public Meals");
      expect(linkText(html, "/meals?tab=mine")).toBe("My Meals (3)");
    }
    expect(linkText(await (await bo.request("/meals")).text(), "/meals?tab=mine")).toBe(
      "My Meals (2)",
    );
  });

  it("mark the open tab as selected", async () => {
    const { anna } = await annaAndBo();

    const selected = (html: string) =>
      html.match(/<a[^>]*aria-selected="true"[^>]*>(.*?)<\/a>/s)?.[1] ?? "";
    expect(text(selected(await (await anna.request("/meals")).text()))).toContain(
      "All public Meals",
    );
    expect(text(selected(await (await anna.request("/meals?tab=mine")).text()))).toContain(
      "My Meals",
    );
  });

  it("are not shown to visitors, who get a button to sign in instead", async () => {
    const html = await (await request("/meals")).text();

    expect(html).not.toContain('role="tablist"');
    expect(html).not.toContain("My Meals");
    expect(linkTexts(html, "/sign-in?returnTo=%2Fmeals")).toContain(
      "Sign in to create your own Meals",
    );
  });

  it("leave out the sign-in button for Users", async () => {
    const { anna } = await annaAndBo();

    expect(await (await anna.request("/meals")).text()).not.toContain(
      "Sign in to create your own Meals",
    );
  });
});

function card(html: string, name: string) {
  const cards = html.match(/<a[^>]*href="\/meals\/\d+"[^>]*>.*?<\/a>/gs) ?? [];
  return text(cards.find((found) => found.includes(name)) ?? "");
}

describe("the cards", () => {
  it("in All public Meals show by-lines, and a badge on the User's own cards only", async () => {
    const { anna } = await annaAndBo();
    const html = await (await anna.request("/meals")).text();

    expect(card(html, "Lentil soup")).toContain("by you");
    expect(card(html, "Lentil soup")).toContain("Public");
    expect(card(html, "Pesto pasta")).toContain("by Bobby");
    expect(card(html, "Pesto pasta")).not.toMatch(/Public|Private/);
    expect(card(html, "Chickpea curry")).toContain("by Mealcomplete");
    expect(card(html, "Chickpea curry")).not.toMatch(/Public|Private/);
  });

  it("show no badges to visitors", async () => {
    await annaAndBo();
    const html = await (await request("/meals")).text();

    expect(card(html, "Lentil soup")).toContain("by Anna");
    expect(card(html, "Lentil soup")).not.toMatch(/Public|Private/);
  });

  it("in My Meals all show by you and their visibility badge", async () => {
    const { anna } = await annaAndBo();
    const html = await (await anna.request("/meals?tab=mine")).text();

    expect(card(html, "Secret stew")).toContain("by you");
    expect(card(html, "Secret stew")).toContain("Private");
    expect(card(html, "Secret stew")).not.toContain("Public");
    expect(card(html, "Lentil soup")).toContain("by you");
    expect(card(html, "Lentil soup")).toContain("Public");
    expect(card(html, "Lentil soup")).not.toContain("Private");
  });
});

describe("the All public Meals tab", () => {
  it("is the default, and shows public Meals only, the User's own public ones included", async () => {
    const { anna } = await annaAndBo();

    for (const path of ["/meals", "/meals?tab=all", "/meals?tab=bogus"]) {
      const html = await (await anna.request(path)).text();
      expect(html).toContain("Lentil soup");
      expect(html).toContain("Pesto pasta");
      expect(html).toContain("Chickpea curry");
      expect(html).not.toContain("Secret stew");
      expect(html).not.toContain("Plum pie");
    }
  });
});

describe("the My Meals tab", () => {
  it("shows every Meal the User owns, private and public, and nobody else's", async () => {
    const { anna } = await annaAndBo();

    const html = await (await anna.request("/meals?tab=mine")).text();

    expect(html).toContain("Secret stew");
    expect(html).toContain("Lentil soup");
    expect(html).not.toContain("Pesto pasta");
    expect(html).not.toContain("Chickpea curry");
  });

  it("offers a User with no Meals to create their first one", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const html = await (await anna.request("/meals?tab=mine")).text();

    expect(text(html)).toContain("You haven't created any Meals yet.");
    expect(linkTexts(html, "/meals/new")).toContain("Create your first Meal");
    expect(html).not.toMatch(/href="\/meals\/\d+"/);
  });

  it("has no empty state once the User owns a Meal", async () => {
    const { anna } = await annaAndBo();

    const html = await (await anna.request("/meals?tab=mine")).text();

    expect(html).not.toContain("Create your first Meal");
  });

  it("sends a visitor to sign in, and back to the tab afterwards", async () => {
    const response = await request("/meals?tab=mine");
    expect(expectRedirect(response)).toBe("/sign-in?returnTo=%2Fmeals%3Ftab%3Dmine");

    const anna = await signUp("anna@example.com", "Anna");
    const signedIn = await anna.postForm("/sign-in?returnTo=%2Fmeals%3Ftab%3Dmine", {
      email: "anna@example.com",
    });
    expect(expectRedirect(signedIn)).toBe("/meals?tab=mine");
    expect((await anna.request("/meals?tab=mine")).status).toBe(200);
  });
});
