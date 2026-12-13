import { describe, expect, it } from "vite-plus/test";
import { request } from "./http";
import { createMeal } from "./meals";
import { makeAdmin, signUp } from "./users";

function headings(html: string) {
  return [...html.matchAll(/<h1[^>]*>(.*?)<\/h1>/gs)].map(([, content = ""]) =>
    content.replace(/<[^>]*>/g, "").trim(),
  );
}

function pageHeader(html: string) {
  return /<header[^>]*data-slot="page-header"[^>]*>(.*?)<\/header>/s.exec(html)?.[1] ?? "";
}

async function signedInOwner() {
  const anna = await signUp("anna@example.com", "Anna");
  const id = await createMeal(anna, { name: "Red lentil soup", ingredients: ["lentils"] });
  return { anna, id };
}

describe.each([
  { page: "the Meals list", path: () => "/meals", title: "Meals" },
  { page: "a Meal", path: (id: number) => `/meals/${id}`, title: "Red lentil soup" },
  { page: "New Meal", path: () => "/meals/new", title: "New Meal" },
  { page: "Edit Meal", path: (id: number) => `/meals/${id}/edit`, title: "Edit Red lentil soup" },
  { page: "Settings", path: () => "/settings", title: "Settings" },
])("the page header on $page", ({ path, title }) => {
  it("is the page's only h1, with the page's title", async () => {
    const { anna, id } = await signedInOwner();

    const html = await (await anna.request(path(id))).text();

    expect(headings(html)).toEqual([title]);
    expect(headings(pageHeader(html))).toEqual([title]);
  });
});

function text(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&#x27;", "'")
    .replace(/\s+/g, " ")
    .trim();
}

function slot(html: string, name: string) {
  return new RegExp(`<[^>]*data-slot="${name}"[^>]*>(.*?)</(?:p|div)>`, "s").exec(html)?.[1];
}

describe("the Meals list's page header", () => {
  it("has no description, and offers a visitor New Meal and the sign-in prompt", async () => {
    const header = pageHeader(await (await request("/meals")).text());

    expect(slot(header, "page-header-description")).toBeUndefined();
    expect(text(header)).toBe("Meals Sign in to create your own Meals New Meal");
  });

  it("offers a signed-in User only New Meal", async () => {
    const { anna } = await signedInOwner();

    const header = pageHeader(await (await anna.request("/meals")).text());

    expect(text(header)).toBe("Meals New Meal");
  });
});

describe.each([
  { page: "New Meal", path: () => "/meals/new" },
  { page: "Edit Meal", path: (id: number) => `/meals/${id}/edit` },
])("the page header on $page", ({ path }) => {
  it("sits above the form, not inside its narrow column", async () => {
    const { anna, id } = await signedInOwner();

    const html = await (await anna.request(path(id))).text();

    const form = /<form[^>]*method="post".*?<\/form>/s.exec(html)?.[0] ?? "";
    expect(form).toContain('name="name"');
    expect(form).not.toContain('data-slot="page-header"');
    expect(html.indexOf('data-slot="page-header"')).toBeLessThan(html.indexOf(form));
  });
});

describe("a Meal's page header", () => {
  it("shows its name, description and the owner's actions, with the by-line and badge below", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Soup",
      description: "Warming.",
      ingredients: ["Water"],
    });

    const header = pageHeader(await (await anna.request(`/meals/${id}`)).text());

    expect(text(header)).toBe("Soup Edit Make public Delete Warming. by you Private");
    expect(slot(header, "page-header-description")).toBe("Warming.");
  });

  it("puts an Admin's notice and its actions above the header, on someone else's Meal", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, {
      name: "Soup",
      ingredients: ["Water"],
      visibility: "public",
    });
    const admin = await signUp("ada@example.com", "Ada");
    await makeAdmin("ada@example.com");

    const html = await (await admin.request(`/meals/${id}`)).text();

    const notice = html.indexOf('role="note"');
    expect(notice).toBeGreaterThan(-1);
    expect(notice).toBeLessThan(html.indexOf('data-slot="page-header"'));
    expect(text(pageHeader(html))).toBe("Soup by Anna");
  });
});

describe("the Settings page", () => {
  it("has a Settings header with no description, then a Username row and a Delete account row", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const html = await (await anna.request("/settings")).text();

    expect(text(pageHeader(html))).toBe("Settings");
    const rows = [
      ...html.matchAll(/<section[^>]*>\s*<div><h2[^>]*>(.*?)<\/h2><p[^>]*>(.*?)<\/p>/gs),
    ];
    expect(rows.map(([, title, description]) => [title, text(description ?? "")])).toEqual([
      ["Username", "Shown on the Meals you share."],
      [
        "Delete account",
        "This permanently deletes your account and your 0 Meals. There's no undo. Type your Username, Anna, to confirm.",
      ],
    ]);
  });

  it("puts each row's input at the top of its column, named but with no label above it", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    const html = await (await anna.request("/settings")).text();

    expect(html).toMatch(/<input(?=[^>]*name="username")(?=[^>]*aria-label="Username")/);
    expect(html).toMatch(
      /<input(?=[^>]*name="confirmation")(?=[^>]*aria-label="Type your Username, Anna, to confirm")/,
    );
    const columns = [...html.matchAll(/<section[^>]*>.*?<\/p><\/div><div>(.*?)<\/section>/gs)];
    expect(columns).toHaveLength(2);
    for (const [, column = ""] of columns) {
      expect(column).not.toContain("<label");
      expect(column.indexOf("<input")).toBeLessThan(column.search(/<(p|button)\b/));
    }
    expect(html).not.toContain('data-slot="card"');
  });
});
