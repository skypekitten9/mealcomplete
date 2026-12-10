import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { seed } from "../app/modules/seed/index.server";
import { Browser, expectRedirect, request, requestWith } from "./http";
import { signIn } from "./users";
import { FakeWorkos } from "./workos";

const seededEmails = [
  "admin@example.com",
  "cook@example.com",
  "newcomer@example.com",
  "first-visit@example.com",
];

function devBar(html: string) {
  return /<[^>]*data-dev-bar[^>]*>.*?<\/aside>/s.exec(html)?.[0] ?? null;
}

function switchForms(html: string) {
  return [...html.matchAll(/<form([^>]*)>(.*?)<\/form>/gs)]
    .map(([, attributes = "", body = ""]) => ({
      action: /action="([^"]*)"/.exec(attributes)?.[1]?.replaceAll("&amp;", "&") ?? null,
      email: /<input[^>]*name="email"[^>]*value="([^"]*)"/.exec(body)?.[1],
    }))
    .filter(({ email }) => email !== undefined);
}

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ");
}

describe("the fake sign-in page", () => {
  it("offers each seeded User as a one-click sign-in, without the dev bar", async () => {
    const html = await (await request("/sign-in?returnTo=%2Fmeals")).text();

    expect(devBar(html)).toBeNull();
    expect(switchForms(html).map(({ email }) => email)).toEqual(seededEmails);
  });

  it("signs in as the picked seeded User and returns to the page", async () => {
    await seed(env.DB);
    const browser = new Browser();

    const response = await browser.postForm("/sign-in?returnTo=%2Fmeals", {
      email: "cook@example.com",
    });

    expect(expectRedirect(response)).toBe("/meals");
    expect(devBar(await (await browser.request("/meals")).text())).toContain("Cora_Cook");
  });
});

describe("the dev bar", () => {
  it("shows a visitor that nobody is signed in and offers every seeded User", async () => {
    const bar = devBar(await (await request("/meals?sort=name")).text());

    expect(bar).not.toBeNull();
    expect(text(bar ?? "")).toContain("Not signed in");
    expect(switchForms(bar ?? "")).toEqual(
      seededEmails.map((email) => ({ action: "/sign-in?returnTo=%2Fmeals%3Fsort%3Dname", email })),
    );
  });

  it("shows who is signed in", async () => {
    await seed(env.DB);
    const cook = await signIn("cook@example.com");

    expect(text(devBar(await (await cook.request("/meals")).text()) ?? "")).toContain(
      "Signed in as Cora_Cook",
    );
  });

  it("marks the signed-in seeded User as the current one", async () => {
    await seed(env.DB);
    const cook = await signIn("cook@example.com");
    const bar = devBar(await (await cook.request("/meals")).text()) ?? "";

    const current = [...bar.matchAll(/<button[^>]*aria-current="true"[^>]*>(.*?)<\/button>/gs)];
    expect(current.map(([, label = ""]) => text(label).trim())).toEqual([
      "Cora_Cook Has private and public Meals",
    ]);
  });

  it("shows a person at the Username step that they are choosing a Username", async () => {
    await seed(env.DB);
    const person = await signIn("first-visit@example.com");

    expect(text(devBar(await (await person.request("/choose-username")).text()) ?? "")).toContain(
      "Choosing a Username",
    );
  });

  it("switches to another seeded User without signing out", async () => {
    await seed(env.DB);
    const browser = await signIn("cook@example.com");

    await browser.postForm("/sign-in?returnTo=%2Fmeals", { email: "admin@example.com" });

    expect(text(devBar(await (await browser.request("/meals")).text()) ?? "")).toContain(
      "Signed in as Ada_Admin",
    );
  });

  it("is absent without sign-in configured", async () => {
    const html = await (await requestWith({ AUTH: undefined }, "/meals")).text();

    expect(devBar(html)).toBeNull();
  });

  it("is absent when signing in through WorkOS", async () => {
    const workos = new FakeWorkos();
    const html = await (await requestWith(workos.bindings, "/meals")).text();

    expect(devBar(html)).toBeNull();
  });
});
