import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { request } from "./http";
import { insertMeal } from "./meals";
import { signUp } from "./users";

/** The names on the Meal cards, in page order. */
function cardNames(html: string) {
  return [...html.matchAll(/<a[^>]*href="\/meals\/\d+"[^>]*>.*?<\/a>/gs)].map(
    ([card]) => /data-slot="card-title"[^>]*>(.*?)<\/div>/s.exec(card)?.[1] ?? "",
  );
}

async function names(path: string) {
  return cardNames(await (await request(path)).text());
}

describe("searching the Meal list", () => {
  it("matches the Meal name, ignoring capitals", async () => {
    expect(await names("/meals?q=CURRY")).toEqual(["Chickpea curry"]);
  });

  it("matches any of the Meal's Ingredients, listing each Meal once", async () => {
    expect(await names("/meals?q=BERRIES")).toEqual(["Greek yoghurt bowl", "Overnight oats"]);
    // Spaghetti bolognese has two Ingredients with tomato in them.
    expect(await names("/meals?q=tomato")).toEqual(["Chickpea curry", "Spaghetti bolognese"]);
  });

  it("treats LIKE wildcards and the escape character as plain text", async () => {
    await signUp("anna@example.com", "Anna");
    for (const name of ["100% rye", "1000 rye", "a_b soup", "axb soup", "back\\slash"]) {
      await insertMeal({ ownerEmail: "anna@example.com", name, visibility: "public" });
    }

    expect(await names(`/meals?q=${encodeURIComponent("0%")}`)).toEqual(["100% rye"]);
    expect(await names("/meals?q=a_b")).toEqual(["a_b soup"]);
    expect(await names(`/meals?q=${encodeURIComponent("k\\s")}`)).toEqual(["back\\slash"]);
    expect(await names("/meals?q=%25")).toEqual(["100% rye"]);
  });
});

async function addPublicMeal(name: string, createdAt?: number) {
  const id = await insertMeal({ ownerEmail: "anna@example.com", name, visibility: "public" });
  if (createdAt !== undefined) {
    await env.DB.prepare("UPDATE meal SET created_at = ? WHERE id = ?").bind(createdAt, id).run();
  }
  return id;
}

describe("sorting the Meal list", () => {
  it("is A–Z by default, ignoring capitals, with same-named Meals in id order", async () => {
    await signUp("anna@example.com", "Anna");
    // In byte order "Soup" comes before "soup"; ignoring capitals, the earlier id goes first.
    for (const name of ["Zucchini bake", "soup", "Soup", "apple pie"]) await addPublicMeal(name);
    const expected = [
      "apple pie",
      "Chickpea curry",
      "Greek yoghurt bowl",
      "Overnight oats",
      "soup",
      "Soup",
      "Spaghetti bolognese",
      "Zucchini bake",
    ];

    for (const path of ["/meals", "/meals?sort=name", "/meals?sort=bogus"]) {
      expect(await names(path)).toEqual(expected);
    }
  });

  it("can be Newest first, with Meals created at the same time newest id first", async () => {
    await signUp("anna@example.com", "Anna");
    await addPublicMeal("Oldest", 100);
    await addPublicMeal("Tied first", 5000);
    await addPublicMeal("Tied second", 5000);
    await addPublicMeal("From the future", 9_999_999_999);

    // The Built-in Meals were all created when the database was migrated, in id order.
    expect(await names("/meals?sort=newest")).toEqual([
      "From the future",
      "Overnight oats",
      "Spaghetti bolognese",
      "Greek yoghurt bowl",
      "Chickpea curry",
      "Tied second",
      "Tied first",
      "Oldest",
    ]);
  });
});

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
}

/** Where the "Show more Meals" link points, or null without one. */
function nextPage(html: string) {
  const link = /<a[^>]*href="([^"]*)"[^>]*>(?:(?!<\/a>).)*Show more Meals/s.exec(html);
  return link?.[1]?.replace(/&amp;/g, "&") ?? null;
}

const stews = Array.from(
  { length: 26 },
  (_, index) => `Stew ${String(index + 1).padStart(2, "0")}`,
);

async function addStews(visibility: "private" | "public" = "public") {
  for (const name of stews) {
    await insertMeal({ ownerEmail: "anna@example.com", name, visibility });
  }
}

describe("paging through the Meal list", () => {
  it("shows the first 24 matching Meals, the total count and a link to the next 24", async () => {
    await signUp("anna@example.com", "Anna");
    await addStews();

    const html = await (await request("/meals?q=stew")).text();

    expect(cardNames(html)).toEqual(stews.slice(0, 24));
    expect(text(html)).toContain("26 Meals");
    expect(nextPage(html)).toBe("/meals?q=stew&offset=24");
    expect(text(html)).not.toContain("That's every Meal.");
  });

  it("ends with the last Meals and That's every Meal.", async () => {
    await signUp("anna@example.com", "Anna");
    await addStews();

    const html = await (await request("/meals?q=stew&offset=24")).text();

    expect(cardNames(html)).toEqual(stews.slice(24));
    expect(text(html)).toContain("26 Meals");
    expect(nextPage(html)).toBeNull();
    expect(text(html)).toContain("That's every Meal.");
  });

  it("has no more Meals when the page ends exactly on the last one", async () => {
    await signUp("anna@example.com", "Anna");
    await addStews();

    const html = await (await request("/meals?q=stew&offset=2")).text();

    expect(cardNames(html)).toEqual(stews.slice(2));
    expect(nextPage(html)).toBeNull();
  });

  it("has a single page, and no end message, when every match fits", async () => {
    const html = await (await request("/meals?q=curry")).text();

    expect(text(html)).toContain("1 Meal ");
    expect(nextPage(html)).toBeNull();
    expect(text(html)).not.toContain("That's every Meal.");
  });

  it("keeps the tab, search and sort on the next page", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    await addStews("private");
    const newestFirst = stews.toReversed();

    const html = await (await anna.request("/meals?tab=mine&q=st&sort=newest")).text();

    expect(cardNames(html)).toEqual(newestFirst.slice(0, 24));
    expect(nextPage(html)).toBe("/meals?tab=mine&q=st&sort=newest&offset=24");
    const last = await (await anna.request("/meals?tab=mine&q=st&sort=newest&offset=24")).text();
    expect(cardNames(last)).toEqual(newestFirst.slice(24));
  });

  it("says when no Meal matches the search", async () => {
    const html = await (await request("/meals?q=haggis")).text();

    expect(text(html)).toContain('No Meals match "haggis".');
    expect(cardNames(html)).toEqual([]);
  });

  it("starts from the first page when the offset is not a whole number", async () => {
    for (const offset of ["-3", "abc", "1.5"]) {
      expect(await names(`/meals?offset=${offset}`)).toContain("Chickpea curry");
    }
  });
});
