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

describe("root route", () => {
  it("links to the Meals", async () => {
    const response = await request("/");

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('href="/meals"');
  });
});

describe("Meal list", () => {
  it("lists every seeded Meal by name, sorted by name", async () => {
    const response = await request("/meals");

    expect(response.status).toBe(200);
    const html = await response.text();
    const names = ["Chickpea curry", "Greek yoghurt bowl", "Overnight oats", "Spaghetti bolognese"];
    const positions = names.map((name) => html.indexOf(name));
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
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
