import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, request } from "./http";
import { createMeal } from "./meals";
import { signIn, signUp } from "./users";

function links(html: string, href: string) {
  return [...html.matchAll(new RegExp(`<a([^>]*href="${href}"[^>]*)>(.*?)</a>`, "gs"))].map(
    ([, attributes = "", content = ""]) => ({
      attributes,
      text: content.replace(/<[^>]*>/g, "").trim(),
    }),
  );
}

function navLink(html: string) {
  return links(html, "/meals").find(
    (link) => link.text === "Meals" && !/data-slot="breadcrumb-link"/.test(link.attributes),
  );
}

function crumbs(html: string) {
  const trail = html.match(/<nav aria-label="breadcrumb".*?<\/nav>/s)?.[0] ?? "";
  return [...trail.matchAll(/<li[^>]*data-slot="breadcrumb-item"[^>]*>(.*?)<\/li>/gs)].map(
    ([, item = ""]) => ({
      label: item.replace(/<[^>]*>/g, "").trim(),
      to: /<a[^>]*href="([^"]*)"/.exec(item)?.[1],
    }),
  );
}

function accountEntry(html: string) {
  const entry = /<(a|button)([^>]*data-account[^>]*)>(.*?)<\/\1>/s.exec(html);
  if (!entry) return null;
  const [, tag, attributes = "", content = ""] = entry;
  return {
    tag,
    menu: attributes.includes('aria-haspopup="menu"'),
    label: /aria-label="([^"]*)"/.exec(attributes)?.[1],
    text: content.replace(/<[^>]*>/g, "").trim(),
  };
}

function inShell(html: string) {
  return html.includes('data-slot="sidebar-wrapper"');
}

async function signedInOwner() {
  const anna = await signUp("anna@example.com", "Anna");
  const id = await createMeal(anna, { name: "Red lentil soup", ingredients: ["lentils"] });
  return { anna, id };
}

const shellPages = [
  {
    page: "the Meals list",
    path: () => "/meals",
    inMeals: true,
    trail: () => [{ label: "Meals" }],
  },
  {
    page: "a Meal",
    path: (id: number) => `/meals/${id}`,
    inMeals: true,
    trail: () => [{ label: "Meals", to: "/meals" }, { label: "Red lentil soup" }],
  },
  {
    page: "New Meal",
    path: () => "/meals/new",
    inMeals: true,
    trail: () => [{ label: "Meals", to: "/meals" }, { label: "New Meal" }],
  },
  {
    page: "Edit Meal",
    path: (id: number) => `/meals/${id}/edit`,
    inMeals: true,
    trail: (id: number) => [
      { label: "Meals", to: "/meals" },
      { label: "Red lentil soup", to: `/meals/${id}` },
      { label: "Edit" },
    ],
  },
  {
    page: "Settings",
    path: () => "/settings",
    inMeals: false,
    trail: () => [{ label: "Settings" }],
  },
];

describe("the home page", () => {
  it("redirects temporarily to the Meals list", async () => {
    const response = await request("/");

    expect(response.status).toBe(302);
    expect(expectRedirect(response)).toBe("/meals");
  });
});

describe.each(shellPages)("the Shell on $page", ({ path, inMeals, trail }) => {
  it("shows the page's breadcrumb trail", async () => {
    const { anna, id } = await signedInOwner();

    const html = await (await anna.request(path(id))).text();

    expect(crumbs(html)).toEqual(trail(id));
  });

  it("has the brand linking to the Meals list, the nav, Celebrate, the theme toggle and the account", async () => {
    const { anna, id } = await signedInOwner();

    const response = await anna.request(path(id));

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(inShell(html)).toBe(true);
    expect(links(html, "/meals").map((link) => link.text)).toContain("Mealcomplete");
    expect(navLink(html)).toBeDefined();
    expect(html).toMatch(
      /aria-disabled="true"[^>]*>(?:(?!<\/li>).)*Meal Plans(?:(?!<\/li>).)*Soon/s,
    );
    expect(html).toContain('aria-label="Celebrate"');
    expect(html).toContain('aria-label="Theme: ');
    expect(html.indexOf("data-account")).toBeGreaterThan(html.indexOf("Meal Plans"));
    expect(accountEntry(html)).toEqual({
      tag: "button",
      menu: true,
      label: undefined,
      text: "Anna",
    });
  });

  it(inMeals ? "highlights Meals in the nav" : "doesn't highlight Meals in the nav", async () => {
    const { anna, id } = await signedInOwner();

    const html = await (await anna.request(path(id))).text();

    expect(navLink(html)?.attributes.includes('aria-current="page"')).toBe(inMeals);
  });
});

describe("the sidebar", () => {
  function sidebarState(html: string) {
    return /<div[^>]*data-state="(\w+)"[^>]*data-slot="sidebar"/.exec(html)?.[1];
  }

  it("renders expanded when no state is remembered", async () => {
    const html = await (await request("/meals")).text();

    expect(sidebarState(html)).toBe("expanded");
  });

  it("renders collapsed when the sidebar_state cookie says so", async () => {
    const html = await (
      await request("/meals", { headers: { Cookie: "theme=dark; sidebar_state=false" } })
    ).text();

    expect(sidebarState(html)).toBe("collapsed");
  });

  it("renders expanded when the sidebar_state cookie says so", async () => {
    const html = await (
      await request("/meals", { headers: { Cookie: "sidebar_state=true" } })
    ).text();

    expect(sidebarState(html)).toBe("expanded");
  });
});

describe("the account entry in a collapsed sidebar", () => {
  const collapsed = { headers: { Cookie: "sidebar_state=false" } };

  it("shows a signed-in User only the icon, named by their Username", async () => {
    const { anna } = await signedInOwner();

    const html = await (await anna.request("/meals", collapsed)).text();

    expect(accountEntry(html)).toEqual({ tag: "button", menu: true, label: "Anna", text: "" });
  });

  it("shows a visitor only the Sign in icon", async () => {
    const html = await (await request("/meals", collapsed)).text();

    expect(accountEntry(html)).toEqual({ tag: "a", menu: false, label: "Sign in", text: "" });
  });
});

describe("pages outside the Shell", () => {
  it.each(["/sign-in", "/choose-username"])("%s renders outside the Shell", async (path) => {
    const browser = await signIn("new@example.com");

    const response = await browser.request(path);

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(inShell(html)).toBe(false);
  });
});
