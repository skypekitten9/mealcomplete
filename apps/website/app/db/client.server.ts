import { drizzle } from "drizzle-orm/d1";
import type { RouterContextProvider } from "react-router";
import { cloudflareContext } from "../context";
import * as schema from "./schema";

export function database(d1: D1Database) {
  return drizzle(d1, { schema });
}

export function getD1(context: Readonly<RouterContextProvider>) {
  return context.get(cloudflareContext).env.DB;
}

export function getDb(context: Readonly<RouterContextProvider>) {
  return database(getD1(context));
}
