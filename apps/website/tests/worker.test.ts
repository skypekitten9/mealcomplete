import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { emptyDatabase } from "./database";

function request(path: string, init?: RequestInit) {
  return exports.default.fetch(`https://mealcomplete.test${path}`, init);
}

function chooseTheme(theme: string) {
  return request("/theme", { method: "POST", body: new URLSearchParams({ theme }) });
}

async function htmlTag(response: Response) {
  return (await response.text()).match(/<html[^>]*>/)?.[0];
}

function expectInOrder(html: string, texts: string[]) {
  const positions = texts.map((text) => html.indexOf(text));
  expect(positions).not.toContain(-1);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
}

function linkText(html: string, href: string) {
  const link = html.match(new RegExp(`<a[^>]*href="${href}"[^>]*>(.*?)</a>`, "s"))?.[1];
  return link?.replace(/<[^>]*>/g, "").trim();
}

describe("root route", () => {
  it("links to the Meals", async () => {
    const response = await request("/");

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('href="/meals"');
  });

  it("server-renders the Celebrate button", async () => {
    const response = await request("/");

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('aria-label="Celebrate"');
  });
});

describe("Meal list", () => {
  it("lists every seeded Meal by name, sorted by name", async () => {
    const response = await request("/meals");

    expect(response.status).toBe(200);
    const html = await response.text();
    const names = ["Chickpea curry", "Greek yoghurt bowl", "Overnight oats", "Spaghetti bolognese"];
    expectInOrder(html, names);
  });

  it("marks only the Meal without a Recipe with No Recipe yet", async () => {
    const html = await (await request("/meals")).text();

    expect(html.match(/No Recipe yet/g)).toHaveLength(1);
    const badge = html.indexOf("No Recipe yet");
    expect(badge).toBeGreaterThan(html.indexOf("Greek yoghurt bowl"));
    expect(badge).toBeLessThan(html.indexOf("Overnight oats"));
  });

  it("summarises each Meal's Ingredients and Steps on its card", async () => {
    const html = await (await request("/meals")).text();

    expect(html).toContain("11 Ingredients · 6 Steps");
    expect(html).toContain("+8 more");
    expect(html).toContain("4 Ingredients · 0 Steps");
    expect(html).toContain('href="/meals/1"');
  });

  it("shows a breadcrumb reading Mealcomplete / Meals", async () => {
    const html = await (await request("/meals")).text();

    const breadcrumb = html.match(/<nav aria-label="breadcrumb".*?<\/nav>/s)?.[0] ?? "";
    expect(linkText(breadcrumb, "/")).toBe("Mealcomplete");
    expect(breadcrumb.replace(/<[^>]*>/g, "")).toMatch(/^\s*Mealcomplete\s*Meals\s*$/);
  });
});

describe("Meal page", () => {
  it("shows a Meal's name, description, Ingredients and Steps in position order", async () => {
    const response = await request("/meals/3");

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("<title>Spaghetti bolognese</title>");
    expect(html).toContain("A slow-simmered beef ragù. Makes enough to freeze half.");
    expectInOrder(html, [
      "1 tbsp olive oil",
      "1 onion, diced",
      "1 carrot, diced",
      "1 celery stick, diced",
      "2 garlic cloves, crushed",
      "500 g beef mince",
      "2 tbsp tomato purée",
      "2 × 400 g tins chopped tomatoes",
      "150 ml red wine",
      "400 g spaghetti",
      "Parmesan, to serve",
      "Soften the onion, carrot and celery in the oil for 10 minutes.",
      "Add the garlic, then the mince, and brown it all over.",
      "Stir in the tomato purée, pour in the wine and let it bubble for 2 minutes.",
      "Add the tomatoes, cover and simmer gently for at least 45 minutes.",
      "Cook the spaghetti, toss it with the sauce and serve with Parmesan.",
    ]);
  });

  it("shows a breadcrumb back to the home page and the Meal list", async () => {
    const html = await (await request("/meals/3")).text();

    const breadcrumb = html.match(/<nav aria-label="breadcrumb".*?<\/nav>/s)?.[0] ?? "";
    expect(linkText(breadcrumb, "/")).toBe("Mealcomplete");
    expect(linkText(breadcrumb, "/meals")).toBe("Meals");
    expectInOrder(breadcrumb, ["Mealcomplete", "Meals", "Spaghetti bolognese"]);
  });

  it("says when a Meal doesn't have a Recipe yet", async () => {
    const response = await request("/meals/2");

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("Greek yoghurt bowl");
    expect(html).toContain("200 g Greek yoghurt");
    expect(html).toContain("This Meal doesn&#x27;t have a Recipe yet.");
  });

  it("returns 404 for a Meal that doesn't exist", async () => {
    const response = await request("/meals/999");

    expect(response.status).toBe(404);
  });

  it("returns 404 for an id that isn't a number", async () => {
    const response = await request("/meals/not-a-number");

    expect(response.status).toBe(404);
  });
});

describe("health route", () => {
  it("returns 200 when D1 is reachable and migrated", async () => {
    const response = await request("/health");

    expect(response.status).toBe(200);
  });

  it("returns 503 when D1 has no migrations applied", async () => {
    await emptyDatabase();

    const response = await request("/health");

    expect(response.status).toBe(503);
  });
});

describe("unknown route", () => {
  it("returns 404", async () => {
    const response = await request("/this-route-does-not-exist");

    expect(response.status).toBe(404);
  });
});

describe("theme", () => {
  it("follows the system when no theme is chosen", async () => {
    expect(await htmlTag(await request("/"))).toContain('data-theme="system"');
  });

  it("renders a chosen theme on the next page load", async () => {
    const chosen = await chooseTheme("dark");
    const cookie = chosen.headers.get("Set-Cookie")?.split(";")[0] ?? "";

    const html = await htmlTag(await request("/", { headers: { Cookie: cookie } }));

    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('class="dark"');
  });

  it("rejects an unknown theme", async () => {
    const response = await chooseTheme("purple");

    expect(response.status).toBe(400);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });

  it("falls back to the system theme when the cookie is invalid", async () => {
    const response = await request("/", { headers: { Cookie: "theme=garbage" } });

    expect(await htmlTag(response)).toContain('data-theme="system"');
  });
});
