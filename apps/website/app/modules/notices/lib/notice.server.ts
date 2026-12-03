import {
  createContext,
  createCookie,
  redirect,
  type MiddlewareFunction,
  type RouterContextProvider,
} from "react-router";
import type { Notice } from "./notice";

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

export async function redirectWithNotice(to: string, message: string) {
  const notice: Notice = { id: crypto.randomUUID(), message };
  return redirect(to, { headers: { "Set-Cookie": await noticeCookie.serialize(notice) } });
}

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
