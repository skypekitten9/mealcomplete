import { describe, expect, it } from "vite-plus/test";
import { expectRedirect, request } from "./http";
import { createMeal, mealForm } from "./meals";
import { makeAdmin, signUp } from "./users";

function text(html: string) {
  return html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

async function signUpAdmin() {
  const admin = await signUp("ada@example.com", "Ada");
  await makeAdmin("ada@example.com");
  return admin;
}

async function annasPublicSoup() {
  const anna = await signUp("anna@example.com", "Anna");
  const id = await createMeal(anna, {
    name: "Soup",
    ingredients: ["water"],
    visibility: "public",
  });
  return { anna, id };
}

function intentButtons(html: string) {
  return (html.match(/<button[^>]*>/g) ?? [])
    .filter((tag) => tag.includes('name="intent"'))
    .map((tag) => /value="([^"]+)"/.exec(tag)?.[1]);
}

function editLinks(html: string) {
  return html.match(/<a[^>]*href="\/meals\/\d+\/edit"[^>]*>/g) ?? [];
}

describe("the Admin banner", () => {
  it("names the owner of a User's public Meal, offering Edit, Make private and Remove", async () => {
    const { id } = await annasPublicSoup();
    const admin = await signUpAdmin();

    const html = await (await admin.request(`/meals/${id}`)).text();

    expect(text(html)).toContain("Admin: this Meal belongs to Anna. They won't be notified.");
    expect(editLinks(html)).toHaveLength(1);
    expect(intentButtons(html)).toEqual(["make-private"]);
    // Remove opens a confirmation first, so its form only renders once the dialog is open.
    expect(text(html)).toContain("Remove");
    expect(text(html)).not.toContain("Delete");
  });

  it("marks a Built-in Meal, offering Edit and Remove but not Make private", async () => {
    const admin = await signUpAdmin();

    const html = await (await admin.request("/meals/1")).text();

    expect(text(html)).toContain("Admin: this is a Built-in Meal.");
    expect(editLinks(html)).toHaveLength(1);
    expect(intentButtons(html)).toEqual([]);
    expect(text(html)).toContain("Remove");
  });

  it("is not shown to Users who aren't Admins", async () => {
    const { anna, id } = await annasPublicSoup();
    const bo = await signUp("bo@example.com", "Bodil");

    for (const [viewer, path] of [
      [bo, `/meals/${id}`],
      [bo, "/meals/1"],
      [anna, `/meals/${id}`],
    ] as const) {
      expect(text(await (await viewer.request(path)).text())).not.toContain("Admin:");
    }
  });
});

describe("an Admin editing a User's public Meal", () => {
  it("saves the changes, and the Meal keeps its owner and stays public", async () => {
    const { id } = await annasPublicSoup();
    const admin = await signUpAdmin();

    expect((await admin.request(`/meals/${id}/edit`)).status).toBe(200);
    const response = await admin.postForm(
      `/meals/${id}/edit`,
      mealForm({ name: "Tidy soup", ingredients: ["water", "salt"] }),
    );

    expect(expectRedirect(response)).toBe(`/meals/${id}`);
    expect(text(await (await request(`/meals/${id}`)).text())).toMatch(
      /Tidy soup by Anna .*water salt/,
    );
  });
});

describe("an Admin's save", () => {
  it("ignores a visibility value sent for a User's Meal", async () => {
    const { id } = await annasPublicSoup();
    const admin = await signUpAdmin();

    await admin.postForm(
      `/meals/${id}/edit`,
      mealForm({ name: "Soup", ingredients: ["water"], visibility: "private" }),
    );

    expect((await request(`/meals/${id}`)).status).toBe(200);
  });

  it("edits a Built-in Meal, ignoring a visibility value sent", async () => {
    const admin = await signUpAdmin();

    const response = await admin.postForm(
      "/meals/1/edit",
      mealForm({ name: "Chickpea stew", ingredients: ["chickpeas"], visibility: "private" }),
    );

    expect(expectRedirect(response)).toBe("/meals/1");
    expect(text(await (await request("/meals/1")).text())).toMatch(
      /Chickpea stew by Mealcomplete .*chickpeas/,
    );
  });

  it("is 404 and changes nothing once the owner has made the Meal private", async () => {
    const { anna, id } = await annasPublicSoup();
    const admin = await signUpAdmin();
    await anna.postForm(`/meals/${id}`, { intent: "make-private" });

    const response = await admin.postForm(
      `/meals/${id}/edit`,
      mealForm({ name: "Tidy soup", ingredients: ["salt"] }),
    );

    expect(response.status).toBe(404);
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toMatch(
      /Soup by you Private .*water/,
    );
  });
});

describe("the Edit Meal page for an Admin", () => {
  it("has no visibility choice on someone else's Meal, and says they're editing as an Admin", async () => {
    const { id } = await annasPublicSoup();
    const admin = await signUpAdmin();

    for (const path of [`/meals/${id}/edit`, "/meals/1/edit"]) {
      const html = await (await admin.request(path)).text();
      expect(html).not.toContain('name="visibility"');
      expect(text(html)).toContain("You're editing as an Admin.");
    }
  });

  it("keeps the visibility choice on the Admin's own Meal", async () => {
    const admin = await signUpAdmin();
    const id = await createMeal(admin, { name: "Toast", ingredients: ["bread"] });

    const html = await (await admin.request(`/meals/${id}/edit`)).text();
    expect(html).toContain('name="visibility"');
    expect(text(html)).not.toContain("editing as an Admin");
  });
});

describe("an Admin making a Meal private", () => {
  it("hides a User's public Meal from everyone but its owner, landing the Admin on the list with a notice", async () => {
    const { anna, id } = await annasPublicSoup();
    const admin = await signUpAdmin();

    const response = await admin.postForm(`/meals/${id}`, { intent: "make-private" });

    expect(expectRedirect(response)).toBe("/meals");
    const list = await (await admin.request("/meals")).text();
    expect(list).toContain(String.raw`\\\"Soup\\\" is now private.`);
    expect((await admin.request(`/meals/${id}`)).status).toBe(404);
    expect((await request(`/meals/${id}`)).status).toBe(404);
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toMatch(/Soup by you Private/);
  });

  it("lets the owner make the Meal public again", async () => {
    const { anna, id } = await annasPublicSoup();
    const admin = await signUpAdmin();
    await admin.postForm(`/meals/${id}`, { intent: "make-private" });

    const response = await anna.postForm(`/meals/${id}`, { intent: "make-public" });

    expect(expectRedirect(response)).toBe(`/meals/${id}`);
    expect((await request(`/meals/${id}`)).status).toBe(200);
  });

  it("refuses to make a Built-in Meal private", async () => {
    const admin = await signUpAdmin();

    expect((await admin.postForm("/meals/1", { intent: "make-private" })).status).toBe(403);
    expect((await request("/meals/1")).status).toBe(200);
  });
});

it("refuses to let an Admin make anything public", async () => {
  const admin = await signUpAdmin();
  const { id } = await annasPublicSoup();

  for (const path of ["/meals/1", `/meals/${id}`]) {
    expect((await admin.postForm(path, { intent: "make-public" })).status).toBe(403);
  }
});

describe("an Admin removing a Meal", () => {
  it("deletes a User's public Meal and lands on the list with a notice", async () => {
    const { anna, id } = await annasPublicSoup();
    const admin = await signUpAdmin();

    const response = await admin.postForm(`/meals/${id}`, { intent: "delete" });

    expect(expectRedirect(response)).toBe("/meals");
    const list = await (await admin.request("/meals")).text();
    expect(list).toContain(String.raw`Removed \\\"Soup\\\".`);
    expect((await anna.request(`/meals/${id}`)).status).toBe(404);
  });

  it("deletes a Built-in Meal", async () => {
    const admin = await signUpAdmin();

    expect(expectRedirect(await admin.postForm("/meals/1", { intent: "delete" }))).toBe("/meals");
    expect((await request("/meals/1")).status).toBe(404);
  });
});

describe("another User's private Meal", () => {
  it("is 404 to an Admin everywhere, and stays unchanged", async () => {
    const anna = await signUp("anna@example.com", "Anna");
    const id = await createMeal(anna, { name: "Secret stew", ingredients: ["1 secret"] });
    const admin = await signUpAdmin();

    expect((await admin.request(`/meals/${id}`)).status).toBe(404);
    expect((await admin.request(`/meals/${id}/edit`)).status).toBe(404);
    const edit = mealForm({ name: "X", ingredients: ["y"] });
    expect((await admin.postForm(`/meals/${id}/edit`, edit)).status).toBe(404);
    for (const intent of ["make-public", "make-private", "delete"]) {
      expect((await admin.postForm(`/meals/${id}`, { intent })).status).toBe(404);
    }
    expect(text(await (await anna.request(`/meals/${id}`)).text())).toMatch(
      /Secret stew by you Private .*1 secret/,
    );
  });
});

it("makes a Meal an Admin creates their own ordinary private Meal", async () => {
  const admin = await signUpAdmin();
  const id = await createMeal(admin, { name: "Toast", ingredients: ["bread"] });

  expect((await request(`/meals/${id}`)).status).toBe(404);
  const html = text(await (await admin.request(`/meals/${id}`)).text());
  expect(html).toMatch(/Toast by you Private/);
  expect(html).not.toContain("Admin:");
});
