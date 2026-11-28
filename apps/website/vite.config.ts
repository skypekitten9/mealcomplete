import { cloudflare } from "@cloudflare/vite-plugin";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import tailwindcss from "@tailwindcss/vite";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite-plus";

const root = import.meta.dirname;

export default defineConfig(async () => ({
  plugins: [
    process.env.VITEST
      ? cloudflareTest({
          wrangler: { configPath: `${root}/wrangler.jsonc` },
          miniflare: {
            bindings: { TEST_MIGRATIONS: await readD1Migrations(`${root}/migrations`) },
          },
        })
      : cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
  ],
  run: {
    tasks: {
      // Never cached: a cache hit would skip applying migrations to a database. Uncached tasks also
      // get the full environment, so CLOUDFLARE_ACCOUNT_ID reaches Wrangler in CI.
      "db:migrate:local": { command: "wrangler d1 migrations apply DB --local", cache: false },
      "db:migrate:remote": { command: "wrangler d1 migrations apply DB --remote", cache: false },
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
  },
}));
