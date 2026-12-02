import { describe, expect, it } from "vite-plus/test";
import { requestWith } from "./http";

describe("without sign-in configured", () => {
  const production = { AUTH: undefined };

  it("hides the Sign in link", async () => {
    const response = await requestWith(production, "/meals");

    expect(response.status).toBe(200);
    expect(await response.text()).not.toMatch(/data-account/);
  });

  it("offers no way to create a Meal on the Meal list", async () => {
    const html = await (await requestWith(production, "/meals")).text();

    expect(html).not.toMatch(/href="\/sign-in/);
    expect(html).not.toMatch(/href="\/meals\/new"/);
  });

  it("has no sign-in page", async () => {
    expect((await requestWith(production, "/sign-in")).status).toBe(404);
  });

  it("ignores a fake session cookie", async () => {
    const signedIn = await requestWith({}, "/sign-in", {
      method: "POST",
      body: new URLSearchParams({ email: "anna@example.com" }),
    });
    const cookie = signedIn.headers.get("Set-Cookie")?.split(";")[0] ?? "";

    const response = await requestWith(production, "/meals", { headers: { Cookie: cookie } });

    expect(response.status).toBe(200);
    expect(await response.text()).not.toMatch(/data-account/);
  });

  it("makes pages that need a User unreachable", async () => {
    expect((await requestWith(production, "/settings")).status).toBe(404);
  });
});

describe("the fake sign-in", () => {
  it("has no WorkOS callback", async () => {
    expect((await requestWith({}, "/callback?code=abc")).status).toBe(404);
  });

  it("refuses to start when WORKOS_API_KEY is set", async () => {
    const response = await requestWith({ WORKOS_API_KEY: "sk_test_123" }, "/sign-in", {
      method: "POST",
      body: new URLSearchParams({ email: "anna@example.com" }),
    });

    expect(response.status).toBe(500);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
});

describe("WorkOS sign-in", () => {
  const workos = {
    AUTH: undefined,
    WORKOS_API_KEY: "sk_test_123",
    WORKOS_CLIENT_ID: "client_123",
    WORKOS_REDIRECT_URI: "https://mealcomplete.test/callback",
    WORKOS_COOKIE_PASSWORD: "a-test-cookie-password-of-32-chars!!",
  };

  it("shows the Sign in link once configured", async () => {
    const html = await (await requestWith(workos, "/meals")).text();

    expect(html).toMatch(/href="\/sign-in/);
  });

  it.each([
    ["a missing setting", { WORKOS_REDIRECT_URI: undefined }],
    ["a cookie password under 32 characters", { WORKOS_COOKIE_PASSWORD: "too-short" }],
  ])("refuses to start with %s", async (_, change) => {
    const response = await requestWith({ ...workos, ...change }, "/meals");

    expect(response.status).toBe(500);
  });
});
