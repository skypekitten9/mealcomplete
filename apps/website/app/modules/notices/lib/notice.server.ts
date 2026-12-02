import {
  createContext,
  createCookie,
  redirect,
  type MiddlewareFunction,
  type RouterContextProvider,
} from "react-router";
import type { Notice } from "./notice";

// Short-lived: a notice that's never shown (the tab was closed mid-redirect) shouldn't turn up
// on some later page.
const noticeCookie = createCookie("notice", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: 60,
});

const noticeContext = createContext<Notice | null>(null);

function isNotice(value: unknown): value is Notice {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Notice).id === "string" &&
    typeof (value as Notice).message === "string"
  );
}

/** Redirects to `to`, showing `message` once on the page the browser lands on. */
export async function redirectWithNotice(to: string, message: string) {
  const notice: Notice = { id: crypto.randomUUID(), message };
  return redirect(to, { headers: { "Set-Cookie": await noticeCookie.serialize(notice) } });
}

/**
 * Reads the pending notice into the router context and clears its cookie, so it's shown once.
 * Only page loads (GET, documents and loader data alike) take it: an action or a resource route
 * running first would otherwise use it up before any page could show it.
 */
export const noticeMiddleware: MiddlewareFunction<Response> = async (
  { request, context },
  next,
) => {
  if (request.method !== "GET") return next();
  const value: unknown = await noticeCookie.parse(request.headers.get("Cookie"));
  const notice = isNotice(value) ? value : null;
  context.set(noticeContext, notice);
  const response = await next();
  const setsNewNotice = response.headers
    .getSetCookie()
    .some((cookie) => cookie.startsWith("notice="));
  if (value !== null && !setsNewNotice) {
    response.headers.append("Set-Cookie", await noticeCookie.serialize("", { maxAge: 0 }));
  }
  return response;
};

export function getNotice(context: Readonly<RouterContextProvider>) {
  return context.get(noticeContext);
}
