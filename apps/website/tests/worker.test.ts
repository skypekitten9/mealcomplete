import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { emptyDatabase } from "./database";

function request(path: string) {
  return exports.default.fetch(`https://mealcomplete.test${path}`);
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
