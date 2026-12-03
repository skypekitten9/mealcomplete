import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";

export async function emptyDatabase() {
  const { results } = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'",
  ).all<{ name: string }>();
  if (results.length === 0) return;
  await env.DB.batch(results.map(({ name }) => env.DB.prepare(`DROP TABLE "${name}"`)));
}

export async function resetDatabase() {
  await emptyDatabase();
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
}
