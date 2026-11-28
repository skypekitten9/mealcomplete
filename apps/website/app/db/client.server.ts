import { drizzle } from "drizzle-orm/d1";
import type { RouterContextProvider } from "react-router";
import { cloudflareContext } from "../context";
import * as schema from "./schema";

export function getDb(context: Readonly<RouterContextProvider>) {
  return drizzle(context.get(cloudflareContext).env.DB, { schema });
}
