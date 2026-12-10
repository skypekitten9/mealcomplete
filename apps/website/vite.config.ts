import { cloudflare } from "@cloudflare/vite-plugin";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

const root = import.meta.dirname;
const strykerWorker = process.env.STRYKER_MUTATOR_WORKER;
const devAuthModes = ["fake", "workos-staging"];
const devAuth = process.env.DEV_AUTH ?? "fake";
if (!devAuthModes.includes(devAuth)) {
  throw new Error(`DEV_AUTH must be one of ${devAuthModes.join(", ")}, not "${devAuth}"`);
}

const browserTests = "app/modules/*/tests/**/*.browser.test.tsx";

export default defineConfig(async ({ command, isPreview }) => ({
  resolve: { tsconfigPaths: true },
  plugins: process.env.VITEST
    ? []
    : [
        cloudflare({
          viteEnvironment: { name: "ssr" },
          config:
            command === "serve" && !isPreview && devAuth === "fake"
              ? { vars: { AUTH: "fake" }, secrets: { required: [] } }
              : undefined,
        }),
        tailwindcss(),
        reactRouter(),
      ],
  run: {
    tasks: {
      "db:migrate:local": { command: "wrangler d1 migrations apply DB --local", cache: false },
      "db:seed": {
        command: "vpx ./scripts/seed.ts",
        dependsOn: ["db:migrate:local"],
        cache: false,
      },
      "db:migrate:remote": { command: "wrangler d1 migrations apply DB --remote", cache: false },
      "test:e2e": { command: "playwright test", dependsOn: ["build"], cache: false },
    },
  },
  test: {
    teardownTimeout: 2_000,
    projects: [
      {
        extends: true,
        plugins: [
          cloudflareTest({
            wrangler: { configPath: `${root}/wrangler.jsonc` },
            miniflare: {
              bindings: {
                TEST_MIGRATIONS: await readD1Migrations(`${root}/migrations`),
                AUTH: "fake",
                WORKOS_API_KEY: "",
              },
            },
          }),
          tailwindcss(),
          reactRouter(),
        ],
        test: {
          name: "worker",
          include: ["tests/**/*.test.ts", "app/modules/*/tests/**/*.test.ts"],
          exclude: [browserTests],
          setupFiles: ["./tests/setup.ts"],
          testTimeout: strykerWorker ? 30_000 : undefined,
          deps: {
            optimizer: {
              ssr: {
                enabled: !strykerWorker,
                include: [
                  "lucide-react",
                  "@base-ui/react/*",
                  "drizzle-orm",
                  "drizzle-orm/d1",
                  "drizzle-orm/sqlite-core",
                  "@workspace/ui > cn",
                  "@workspace/ui > class-variance-authority",
                  "@workspace/ui > sonner",
                ],
              },
            },
          },
        },
      },
      {
        extends: true,
        plugins: [tailwindcss()],
        optimizeDeps: {
          include: [
            "react",
            "react/jsx-dev-runtime",
            "react-dom/client",
            "react-router",
            "lucide-react",
            "@base-ui/react/*",
            "@hiseb/confetti",
          ],
        },
        test: {
          name: "browser",
          include: [browserTests],
          setupFiles: ["./tests/browser/setup.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
}));
