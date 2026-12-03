import { count } from "drizzle-orm";
import { getDb } from "../db/client.server";
import { meal } from "../db/schema";
import type { Route } from "./+types/health";

export async function loader({ context }: Route.LoaderArgs) {
  try {
    await getDb(context).select({ count: count() }).from(meal);
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}
