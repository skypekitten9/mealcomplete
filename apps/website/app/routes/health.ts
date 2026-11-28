import { count } from "drizzle-orm";
import { getDb } from "../db/client.server";
import { statusMessage } from "../db/schema";
import type { Route } from "./+types/health";

/** Returns 200 only when the Worker can query the migrated D1 database. */
export async function loader({ context }: Route.LoaderArgs) {
  try {
    await getDb(context).select({ count: count() }).from(statusMessage);
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}
