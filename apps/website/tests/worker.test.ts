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
  it("renders the status message seeded into D1", async () => {
    const response = await request("/");

    expect(response.status).toBe(200);
    expect(await response.text()).toContain("Mealcomplete is connected to D1.");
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
