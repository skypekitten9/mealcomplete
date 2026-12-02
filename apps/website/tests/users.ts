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
