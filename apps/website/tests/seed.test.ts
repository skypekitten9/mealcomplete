import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { seed } from "../app/modules/seed/index.server";
import { expectRedirect, request } from "./http";
import { chooseUsername, signIn, signUp } from "./users";

function accountName(html: string) {
  return /<(a|button)[^>]*data-account[^>]*>(.*?)<\/\1>/s
    .exec(html)?.[2]
    ?.replace(/<[^>]*>/g, "")
    .trim();
}

function cardNames(html: string) {
  return [...html.matchAll(/<a[^>]*href="\/meals\/\d+"[^>]*>.*?<\/a>/gs)].map(
    ([card]) => /data-slot="card-title"[^>]*>(.*?)<\/div>/s.exec(card)?.[1] ?? "",
  );
}

describe("the seed", () => {
  it("signs the Cook in with their Username and their private and public Meals", async () => {
    await seed(env.DB);
    const cook = await signIn("cook@example.com");

    expect(accountName(await (await cook.request("/meals")).text())).toBe("Cora_Cook");
    expect(cardNames(await (await cook.request("/meals?tab=mine")).text()).sort()).toEqual([
      "Red lentil soup",
      "Secret pancakes",
    ]);
  });

  it("shows visitors the Cook's public Meal but not the private one", async () => {
    await seed(env.DB);

    const names = cardNames(await (await request("/meals")).text());
    expect(names).toContain("Red lentil soup");
    expect(names).not.toContain("Secret pancakes");
  });

  it("makes the Admin an Admin", async () => {
    await seed(env.DB);
    const admin = await signIn("admin@example.com");
    const soup = /href="\/meals\/(\d+)"[^>]*>(?:(?!<\/a>).)*Red lentil soup/s.exec(
      await (await request("/meals")).text(),
    )?.[1];

    const edit = await admin.request(`/meals/${soup}/edit`);
    expect(edit.status).toBe(200);
  });

  it("gives the newcomer a Username and no Meals", async () => {
    await seed(env.DB);
    const newcomer = await signIn("newcomer@example.com");

    expect(accountName(await (await newcomer.request("/meals")).text())).toBe("Nina_Newcomer");
    expect(cardNames(await (await newcomer.request("/meals?tab=mine")).text())).toEqual([]);
  });

  it("sends the first-visit person to the Username step", async () => {
    await seed(env.DB);
    const person = await signIn("first-visit@example.com");

    expect(expectRedirect(await person.request("/meals"))).toBe(
      "/choose-username?returnTo=%2Fmeals",
    );
  });

  it("resets the seeded Users when run again", async () => {
    await seed(env.DB);
    const cook = await signIn("cook@example.com");
    await cook.postForm("/settings", { intent: "change-username", username: "Corinna" });
    await chooseUsername(await signIn("first-visit@example.com"), "Fiona");

    await seed(env.DB);

    expect(accountName(await (await cook.request("/meals")).text())).toBe("Cora_Cook");
    expect(cardNames(await (await cook.request("/meals?tab=mine")).text()).sort()).toEqual([
      "Red lentil soup",
      "Secret pancakes",
    ]);
    const person = await signIn("first-visit@example.com");
    expect(expectRedirect(await person.request("/meals"))).toMatch(/^\/choose-username/);
  });

  it("leaves Users who aren't seeded alone", async () => {
    const anna = await signUp("anna@example.com", "Anna");

    await seed(env.DB);

    expect(accountName(await (await anna.request("/meals")).text())).toBe("Anna");
  });
});
