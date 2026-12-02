import { beforeEach, describe, expect, it } from "vite-plus/test";
import type { Browser } from "./http";
import { expectRedirect, origin } from "./http";
import { chooseUsername, deleteAccount } from "./users";
import { FakeWorkos, signInThroughWorkos, workosBrowser } from "./workos";

let workos: FakeWorkos;

async function signUpThroughWorkos(userId: string, username: string): Promise<Browser> {
  const browser = workosBrowser(workos);
  await signInThroughWorkos(browser, workos, userId);
  await chooseUsername(browser, username);
  return browser;
}

beforeEach(() => {
  workos = new FakeWorkos().install();
});

describe("signing in through WorkOS", () => {
  it("sends the visitor to the hosted AuthKit page", async () => {
    const response = await workosBrowser(workos).request("/sign-in?returnTo=%2Fmeals");

    const hosted = new URL(expectRedirect(response));
    expect(`${hosted.origin}${hosted.pathname}`).toBe(
      "https://api.workos.com/user_management/authorize",
    );
    expect(hosted.searchParams.get("provider")).toBe("authkit");
    expect(hosted.searchParams.get("client_id")).toBe(workos.clientId);
    expect(hosted.searchParams.get("redirect_uri")).toBe(`${origin}/callback`);
    expect(hosted.searchParams.get("state")).toBeTruthy();
  });

  it("also starts from the sign-in form's POST", async () => {
    const response = await workosBrowser(workos).postForm("/sign-in?returnTo=%2Fmeals", {});

    expect(new URL(expectRedirect(response)).searchParams.get("provider")).toBe("authkit");
  });

  it("keeps the sign-in state in a short-lived cookie only the callback receives", async () => {
    const response = await workosBrowser(workos).request("/sign-in");

    const cookie = response.headers.get("Set-Cookie") ?? "";
    expect(cookie).toMatch(/^wos_sign_in=/);
    expect(cookie).toMatch(/; Max-Age=600/);
    expect(cookie).toMatch(/; Path=\/callback/);
    expect(cookie).toMatch(/; HttpOnly/);
    expect(cookie).toMatch(/; Secure/);
    expect(cookie).toMatch(/; SameSite=Lax/);
  });

  it("sets a lasting, HttpOnly session cookie and drops the sign-in state", async () => {
    const response = await signInThroughWorkos(workosBrowser(workos), workos, "user_anna");

    const [session, signInState] = response.headers.getSetCookie();
    expect(session).toMatch(/^wos_session=[^;]/);
    expect(session).toMatch(/; Max-Age=34560000/);
    expect(session).toMatch(/; Path=\/;/);
    expect(session).toMatch(/; HttpOnly/);
    expect(session).toMatch(/; Secure/);
    expect(session).toMatch(/; SameSite=Lax/);
    expect(signInState).toMatch(/^wos_sign_in=; Max-Age=0/);
  });

  it("refuses a callback without a code, as when sign-in was cancelled", async () => {
    const browser = workosBrowser(workos);
    const start = await browser.request("/sign-in");
    const state = new URL(start.headers.get("Location") ?? "").searchParams.get("state") ?? "";

    const response = await browser.request(
      `/callback?${new URLSearchParams({ error: "access_denied", state })}`,
    );

    expect(response.status).toBe(400);
  });

  it("returns to the page the visitor was on", async () => {
    const browser = workosBrowser(workos);

    const response = await signInThroughWorkos(browser, workos, "user_anna", "/meals?sort=name");

    expect(expectRedirect(response)).toBe("/meals?sort=name");
    expect(response.headers.get("Set-Cookie")).toMatch(/HttpOnly/i);
  });

  it("signs in a new user who then picks a Username", async () => {
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna");

    expect(expectRedirect(await browser.request("/meals"))).toBe(
      "/choose-username?returnTo=%2Fmeals",
    );
    await chooseUsername(browser, "anna");
    expect(await (await browser.request("/meals")).text()).toMatch(/anna/);
  });

  it("refuses a callback that this browser didn't start", async () => {
    const attacker = workosBrowser(workos);
    const start = await attacker.request("/sign-in");
    const state = new URL(start.headers.get("Location") ?? "").searchParams.get("state") ?? "";
    const code = workos.issueCode("user_attacker");

    const response = await workosBrowser(workos).request(
      `/callback?${new URLSearchParams({ code, state })}`,
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
});

describe("an expired access token", () => {
  beforeEach(() => {
    workos.accessTokenLifetime = -60;
  });

  it("is refreshed when saving a form, which still saves", async () => {
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna", "/meals");

    const response = await chooseUsername(browser, "anna", "/meals");

    expect(expectRedirect(response)).toBe("/meals");
    expect(workos.refreshes).toBe(1);
    expect(response.headers.get("Set-Cookie")).toMatch(/^wos_session=/);
  });

  it("is refreshed when loading a page", async () => {
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna");
    await chooseUsername(browser, "anna");

    const html = await (await browser.request("/meals")).text();

    expect(html).toMatch(/anna/);
  });

  it("signs the user out once their session has ended", async () => {
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna");
    await chooseUsername(browser, "anna");
    workos.refreshOutcome = "session-ended";

    const response = await browser.request("/meals");

    expect(await response.text()).toMatch(/Sign in/);
    expect(response.headers.get("Set-Cookie")).toMatch(/^wos_session=;/);
  });

  it("sends a new user on to the Username step with the refreshed session", async () => {
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna");

    const response = await browser.request("/meals");

    expect(expectRedirect(response)).toBe("/choose-username?returnTo=%2Fmeals");
    expect(response.headers.get("Set-Cookie")).toMatch(/^wos_session=[^;]/);
  });

  it("still lets the user sign out, whose ended session wins over the refreshed one", async () => {
    const browser = await signUpThroughWorkos("user_anna", "anna");
    const refreshesBefore = workos.refreshes;

    const response = await browser.postForm("/sign-out", {});

    expect(workos.refreshes).toBe(refreshesBefore + 1);
    expect(response.headers.getSetCookie().at(-1)).toMatch(/^wos_session=;/);
    expect(await (await browser.request("/meals")).text()).toMatch(/Sign in/);
  });

  it("keeps the session when WorkOS can't be reached, for the next try", async () => {
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna");
    workos.refreshOutcome = "unavailable";

    const response = await browser.request("/meals");

    expect(response.status).toBe(503);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
});

describe("signing out of WorkOS", () => {
  it("ends the session here and at WorkOS, then comes back home", async () => {
    const browser = await signUpThroughWorkos("user_anna", "anna");

    const response = await browser.postForm("/sign-out", {});

    const logout = new URL(expectRedirect(response));
    expect(`${logout.origin}${logout.pathname}`).toBe(
      "https://api.workos.com/user_management/sessions/logout",
    );
    expect(logout.searchParams.get("session_id")).toMatch(/^session_/);
    expect(logout.searchParams.get("return_to")).toBe(`${origin}/`);
    expect(response.headers.getSetCookie().at(-1)).toMatch(/^wos_session=; Max-Age=0/);
    expect(await (await browser.request("/meals")).text()).toMatch(/Sign in/);
  });

  it("goes home when there's no session to end", async () => {
    const response = await workosBrowser(workos).postForm("/sign-out", {});

    expect(expectRedirect(response)).toBe("/");
  });
});

describe("deleting an account signed in through WorkOS", () => {
  it("deletes the user at WorkOS and ends the session", async () => {
    const browser = await signUpThroughWorkos("user_anna", "anna");

    const response = await deleteAccount(browser, "anna");

    expect(expectRedirect(response)).toBe("/");
    expect(workos.deletedUsers).toEqual(["user_anna"]);
    expect(response.headers.getSetCookie()).toContainEqual(expect.stringMatching(/^wos_session=;/));
  });

  it("keeps the account when WorkOS fails to delete the user", async () => {
    const browser = await signUpThroughWorkos("user_anna", "anna");
    workos.deleteFails = true;

    const response = await deleteAccount(browser, "anna");

    expect(response.status).toBe(502);
    expect(await (await browser.request("/meals")).text()).toMatch(/anna/);
  });
});

describe("when WorkOS can't be reached", () => {
  it("keeps the session of a user whose token can't be checked, for the next try", async () => {
    workos.jwksAvailable = false;
    const browser = workosBrowser(workos);
    await signInThroughWorkos(browser, workos, "user_anna");

    const response = await browser.request("/meals");

    expect(response.status).toBe(503);
    expect(response.headers.get("Set-Cookie")).toBeNull();
  });
});

describe("a session cookie sealed with another cookie password", () => {
  it("counts as signed out and is cleared", async () => {
    const browser = await signUpThroughWorkos("user_anna", "anna");
    workos.bindings.WORKOS_COOKIE_PASSWORD = "a-different-cookie-password-32-chars";

    const response = await browser.request("/meals");

    expect(await response.text()).toMatch(/Sign in/);
    expect(response.headers.get("Set-Cookie")).toMatch(/^wos_session=;/);
  });

  it("signs out by going home", async () => {
    const browser = await signUpThroughWorkos("user_anna", "anna");
    workos.bindings.WORKOS_COOKIE_PASSWORD = "a-different-cookie-password-32-chars";

    const response = await browser.postForm("/sign-out", {});

    expect(expectRedirect(response)).toBe("/");
  });
});
