import { env } from "cloudflare:workers";
import { Browser } from "./http";

/** Signs in through the fake sign-in form, returning a Browser that keeps the session cookie. */
export async function signIn(email: string, returnTo = "/") {
  const browser = new Browser();
  const response = await browser.postForm(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`, {
    email,
  });
  if (response.status !== 302) throw new Error(`Fake sign-in failed with ${response.status}`);
  return browser;
}

/** Submits the Username step form. */
export function chooseUsername(browser: Browser, username: string, returnTo = "/") {
  return browser.postForm(`/choose-username?returnTo=${encodeURIComponent(returnTo)}`, {
    username,
  });
}

/** Signs in and picks a Username, giving a fully set-up User. */
export async function signUp(email: string, username: string) {
  const browser = await signIn(email);
  const response = await chooseUsername(browser, username);
  if (response.status !== 302)
    throw new Error(`Choosing a Username failed with ${response.status}`);
  return browser;
}

/** Flips the Admin flag by hand, as the maintainer does in D1. */
export async function makeAdmin(email: string) {
  await env.DB.prepare("UPDATE user SET is_admin = 1 WHERE id = ?")
    .bind(`user_fake_${email}`)
    .run();
}

/** Submits the settings page's Change Username form. */
export function changeUsername(browser: Browser, username: string) {
  return browser.postForm("/settings", { intent: "change-username", username });
}

/** Submits the settings page's Delete account form, typing `confirmation` as the Username. */
export function deleteAccount(browser: Browser, confirmation: string) {
  return browser.postForm("/settings", { intent: "delete-account", confirmation });
}
