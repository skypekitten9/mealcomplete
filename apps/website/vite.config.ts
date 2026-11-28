import { cloudflare } from "@cloudflare/vite-plugin";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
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
    reactRouter(),
  ],
  test: {
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
  },
}));
