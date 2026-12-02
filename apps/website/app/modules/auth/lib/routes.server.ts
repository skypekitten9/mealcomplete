import type { RouterContextProvider } from "react-router";
import { returnPathFrom } from "./return-path";
import { authState } from "./session.server";

type Context = Readonly<RouterContextProvider>;

function activeImplementation(context: Context) {
  const { implementation } = authState(context);
  if (!implementation) throw new Response("Not Found", { status: 404 });
  return implementation;
}

export function signInPage(context: Context, request: Request) {
  return activeImplementation(context).signInPage(returnPathFrom(request));
}

export function signIn(context: Context, request: Request) {
  return activeImplementation(context).signIn(request, returnPathFrom(request));
}

export function callback(context: Context, request: Request) {
  return activeImplementation(context).callback(request);
}

export function signOut(context: Context, request: Request) {
  return activeImplementation(context).signOut(request);
}
