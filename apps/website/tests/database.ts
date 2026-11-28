import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";

/** Drops every table, leaving a database with no migrations applied. */
export async function emptyDatabase() {
  const { results } = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'",
  ).all<{ name: string }>();
  if (results.length === 0) return;
  await env.DB.batch(results.map(({ name }) => env.DB.prepare(`DROP TABLE "${name}"`)));
}

/** Resets the database to the state the committed migrations produce, seed data included. */
export async function resetDatabase() {
  await emptyDatabase();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
}
