import { createCookie, data, redirect } from "react-router";
import { formText } from "./form-text";
import type { AuthImplementation } from "./auth-implementation";

// Signed so a hand-edited cookie can't become another User. The secret needn't be secret: the fake
// only runs locally and in tests, never alongside WorkOS.
const sessionCookie = createCookie("fake_session", {
  path: "/",
  httpOnly: true,
  sameSite: "lax",
  secrets: ["mealcomplete-fake-auth"],
});

const idPrefix = "user_fake_";

// Lets tests and developers see what a failed deletion at WorkOS does.
const failingDeletionId = `${idPrefix}delete-fails@example.com`;

export const fakeAuth: AuthImplementation = {
  async readSession(request) {
    const value: unknown = await sessionCookie.parse(request.headers.get("Cookie"));
    const userId = typeof value === "string" && value.startsWith(idPrefix) ? value : null;
    return { userId, headers: new Headers() };
  },

  async signInPage(returnTo) {
    return { returnTo };
  },

  async signIn(request, returnTo) {
    const email = formText(await request.formData(), "email").trim();
    if (!email) throw data("Enter an email", { status: 400 });
    return redirect(returnTo, {
      headers: { "Set-Cookie": await sessionCookie.serialize(`${idPrefix}${email}`) },
    });
  },

  async callback() {
    throw new Response("Not Found", { status: 404 });
  },

  async signOut(request) {
    return redirect("/", { headers: await this.endSession(request) });
  },

  async deleteUser(userId) {
    if (userId === failingDeletionId) throw new Error("The fake fails to delete this user");
  },

  async endSession() {
    return new Headers({ "Set-Cookie": await sessionCookie.serialize("", { maxAge: 0 }) });
  },
};
