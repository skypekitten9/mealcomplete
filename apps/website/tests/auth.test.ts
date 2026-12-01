import { describe, expect, it } from "vite-plus/test";
import { Browser, expectRedirect, postForm, request } from "./http";
import { chooseUsername, makeAdmin, signIn, signUp } from "./users";

function accountLink(html: string) {
  const link = html.match(/<a([^>]*data-account[^>]*)>(.*?)<\/a>/s);
  if (!link) return null;
  const href = link[1]?.match(/href="([^"]*)"/)?.[1]?.replaceAll("&amp;", "&");
  return { href, text: link[2]?.replace(/<[^>]*>/g, "").trim() };
}

describe("header account control", () => {
  it("shows visitors Sign in, returning to the page they're on", async () => {
    const html = await (await request("/meals?sort=name")).text();

    expect(accountLink(html)).toEqual({
      href: "/sign-in?returnTo=%2Fmeals%3Fsort%3Dname",
      text: "Sign in",
    });
  });

  it("shows Sign in on the home page", async () => {
    const html = await (await request("/")).text();

    expect(accountLink(html)?.text).toBe("Sign in");
  });
});

describe("fake sign-in", () => {
  it("shows a form with an email field", async () => {
    const response = await request("/sign-in?returnTo=%2Fmeals");

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toMatch(/<input[^>]*name="email"/);
    expect(html).toMatch(/<form[^>]*method="post"/);
  });

  it("sets a session cookie and redirects to the return path", async () => {
    const browser = new Browser();

    const response = await browser.postForm("/sign-in?returnTo=%2Fmeals%2F3", {
      email: "anna@example.com",
    });

    expect(expectRedirect(response)).toBe("/meals/3");
    expect(response.headers.get("Set-Cookie")).toMatch(/HttpOnly/i);
  });

  it.each([
    "https://evil.example/",
    "//evil.example/",
    "/\\evil.example/",
    "/.//evil.example/",
    "/a/..//evil.example/",
    "/./\\evil.example/",
    "meals",
    "",
  ])("falls back to the home page for the return path %j", async (returnTo) => {
    const response = await postForm(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`, {
      email: "anna@example.com",
    });

    expect(expectRedirect(response)).toBe("/");
  });

  it("gives the same email the same User", async () => {
    await signUp("anna@example.com", "Anna");

    const again = await signIn("anna@example.com");

    expect(accountLink(await (await again.request("/meals")).text())?.text).toBe("Anna");
  });

  it("refuses an empty email", async () => {
    const response = await postForm("/sign-in", { email: "  " });

    expect(response.status).toBe(400);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
});

describe("Username step gate", () => {
  it.each(["/", "/meals", "/meals/3", "/settings"])(
    "sends a User without a Username from %s to the Username step and back",
    async (path) => {
      const browser = await signIn("new@example.com");

      const response = await browser.request(path);

      expect(expectRedirect(response)).toBe(
        `/choose-username?returnTo=${encodeURIComponent(path)}`,
      );
    },
  );

  it("gates form posts to pages too", async () => {
    const browser = await signIn("new@example.com");

    const response = await browser.postForm("/meals", {});

    expect(expectRedirect(response)).toMatch(/^\/choose-username\?/);
  });

  it.each([
    ["the Username step", "/choose-username"],
    ["the sign-in page", "/sign-in"],
    ["the health check", "/health"],
  ])("lets a User without a Username reach %s", async (_, path) => {
    const browser = await signIn("new@example.com");

    expect((await browser.request(path)).status).toBe(200);
  });

  it("lets a User without a Username change the theme", async () => {
    const browser = await signIn("new@example.com");

    const response = await browser.postForm("/theme", { theme: "dark" });

    expect(response.status).toBe(200);
  });

  it("lets a User without a Username sign out", async () => {
    const browser = await signIn("new@example.com");

    const response = await browser.postForm("/sign-out", {});

    expect(expectRedirect(response)).toBe("/");
    expect(accountLink(await (await browser.request("/meals")).text())?.text).toBe("Sign in");
  });

  it("leaves visitors alone", async () => {
    expect((await request("/meals/3")).status).toBe(200);
  });
});

describe("settings", () => {
  it("sends a visitor to sign in and back to settings", async () => {
    await signUp("anna@example.com", "Anna");

    const response = await request("/settings");

    expect(expectRedirect(response)).toBe("/sign-in?returnTo=%2Fsettings");
    const browser = new Browser();
    const signedIn = await browser.postForm("/sign-in?returnTo=%2Fsettings", {
      email: "anna@example.com",
    });
    expect(expectRedirect(signedIn)).toBe("/settings");
    expect((await browser.request("/settings")).status).toBe(200);
  });

  it("shows the User's Username and a Sign out button", async () => {
    const browser = await signUp("anna@example.com", "Anna");

    const response = await browser.request("/settings");

    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain("Anna");
    expect(html).toMatch(/<form[^>]*action="\/sign-out"/);
    expect(html).not.toContain(">Admin<");
  });

  it("says when the User is an Admin", async () => {
    const browser = await signUp("anna@example.com", "Anna");
    await makeAdmin("anna@example.com");

    const html = await (await browser.request("/settings")).text();

    expect(html).toContain(">Admin<");
  });

  it("signs the User out, clearing the session", async () => {
    const browser = await signUp("anna@example.com", "Anna");

    const response = await browser.postForm("/sign-out", {});

    expect(expectRedirect(response)).toBe("/");
    expect(expectRedirect(await browser.request("/settings"))).toBe(
      "/sign-in?returnTo=%2Fsettings",
    );
    expect(accountLink(await (await browser.request("/meals")).text())?.text).toBe("Sign in");
  });
});

describe("Username step", () => {
  it("sends a visitor to sign in first", async () => {
    const response = await request("/choose-username?returnTo=%2Fmeals");

    expect(expectRedirect(response)).toBe(
      `/sign-in?returnTo=${encodeURIComponent("/choose-username?returnTo=%2Fmeals")}`,
    );
  });

  it("shows a Username field and a way to sign out", async () => {
    const browser = await signIn("new@example.com");

    const html = await (await browser.request("/choose-username")).text();

    expect(html).toMatch(/<input[^>]*name="username"/);
    expect(html).toMatch(/<form[^>]*action="\/sign-out"/);
  });

  it("lands the User on the page they were heading to", async () => {
    const browser = await signIn("new@example.com", "/meals/3");

    const response = await chooseUsername(browser, "Anna", "/meals/3");

    expect(expectRedirect(response)).toBe("/meals/3");
    expect((await browser.request("/meals/3")).status).toBe(200);
  });

  it.each(["https://evil.example/", "/.//evil.example/", "/a/..//evil.example/"])(
    "refuses the off-site return path %j",
    async (returnTo) => {
      const browser = await signIn("new@example.com");

      const response = await chooseUsername(browser, "Anna", returnTo);

      expect(expectRedirect(response)).toBe("/");
    },
  );

  it("shows the Username as typed, linking to settings", async () => {
    const browser = await signIn("new@example.com");
    await chooseUsername(browser, "  Anna.B  ");

    const html = await (await browser.request("/meals")).text();

    expect(accountLink(html)).toEqual({ href: "/settings", text: "Anna.B" });
  });

  it("sends a User who already has a Username on to the return path", async () => {
    const browser = await signUp("anna@example.com", "Anna");

    const response = await browser.request("/choose-username?returnTo=%2Fmeals");

    expect(expectRedirect(response)).toBe("/meals");
  });

  it("uses the Username check", async () => {
    const browser = await signIn("new@example.com");

    const response = await chooseUsername(browser, "a b");

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Use 3 to 30 letters, digits, _ or .");
  });

  it("refuses a reserved name", async () => {
    const browser = await signIn("new@example.com");

    const response = await chooseUsername(browser, "Support");

    expect(response.status).toBe(400);
    expect(await response.text()).toContain("That Username is reserved.");
  });

  it("refuses a Username another User has, ignoring capitals", async () => {
    await signUp("anna@example.com", "Anna");
    const browser = await signIn("other@example.com");

    const response = await chooseUsername(browser, "aNNA");

    expect(response.status).toBe(400);
    const html = await response.text();
    expect(html).toContain("That Username is taken.");
    expect(html).toMatch(/<input[^>]*value="aNNA"/);
    expect(expectRedirect(await browser.request("/meals"))).toMatch(/^\/choose-username\?/);
  });
});
