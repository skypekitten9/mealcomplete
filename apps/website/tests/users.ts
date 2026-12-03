import { env } from "cloudflare:workers";
import { Browser } from "./http";

export async function signIn(email: string, returnTo = "/") {
  const browser = new Browser();
  const response = await browser.postForm(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`, {
    email,
  });
  if (response.status !== 302) throw new Error(`Fake sign-in failed with ${response.status}`);
  return browser;
}

export function chooseUsername(browser: Browser, username: string, returnTo = "/") {
  return browser.postForm(`/choose-username?returnTo=${encodeURIComponent(returnTo)}`, {
    username,
  });
}

export async function signUp(email: string, username: string) {
  const browser = await signIn(email);
  const response = await chooseUsername(browser, username);
  if (response.status !== 302)
    throw new Error(`Choosing a Username failed with ${response.status}`);
  return browser;
}

export async function makeAdmin(email: string) {
  await env.DB.prepare("UPDATE user SET is_admin = 1 WHERE id = ?")
    .bind(`user_fake_${email}`)
    .run();
}

export function changeUsername(browser: Browser, username: string) {
  return browser.postForm("/settings", { intent: "change-username", username });
}

export function deleteAccount(browser: Browser, confirmation: string) {
  return browser.postForm("/settings", { intent: "delete-account", confirmation });
}
