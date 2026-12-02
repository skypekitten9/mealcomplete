import { existsSync, readFileSync } from "node:fs";
import { cloudflare } from "@cloudflare/vite-plugin";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

const root = import.meta.dirname;
// Set in each Vitest process that Stryker starts.
const strykerWorker = process.env.STRYKER_MUTATOR_WORKER;
// Staging WorkOS keys in .dev.vars switch `vp dev` from the fake sign-in to WorkOS, since the fake
// refuses to run next to a WorkOS API key.
const devVars = `${root}/.dev.vars`;
const devUsesWorkos =
  existsSync(devVars) && /^\s*WORKOS_API_KEY\s*=/m.test(readFileSync(devVars, "utf8"));

const browserTests = "app/modules/*/tests/**/*.browser.test.tsx";

export default defineConfig(async ({ command, isPreview }) => ({
  // Resolves the `~/*` alias that shadcn components added to this app import from.
  resolve: { tsconfigPaths: true },
  // Under Vitest each project brings its own plugins: the browser project must not load the Workers
  // plugin or React Router's, which expect to build the whole app.
  plugins: process.env.VITEST
    ? []
    : [
        cloudflare({
          viteEnvironment: { name: "ssr" },
          // The fake sign-in for `vp dev` only. A build never gets it, so production can't either.
          config:
            command === "serve" && !isPreview && !devUsesWorkos
              ? { vars: { AUTH: "fake" } }
              : undefined,
        }),
        tailwindcss(),
        reactRouter(),
      ],
  run: {
    tasks: {
      // Never cached: a cache hit would skip applying migrations to a database. Uncached tasks also
      // get the full environment, so CLOUDFLARE_ACCOUNT_ID reaches Wrangler in CI.
      "db:migrate:local": { command: "wrangler d1 migrations apply DB --local", cache: false },
      "db:migrate:remote": { command: "wrangler d1 migrations apply DB --remote", cache: false },
      // The full-app sanity test (ADR-0003). Never cached: it tests a build rather than producing one.
      "test:e2e": { command: "playwright test", dependsOn: ["build"], cache: false },
    },
  },
  test: {
    // React Router's plugin starts a typegen watcher when a project's config resolves, and closes it
    // only when that project's server closes. `--project browser` resolves the worker project but
    // never starts it, so the watcher keeps Vitest alive until this timeout force-exits it (after
    // results are reported). A full run closes in well under a second.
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
                // Wrangler also loads .dev.vars here, whose Staging WorkOS key would stop the fake.
                // Tests that sign in through WorkOS set their own.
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
          // Without the pre-bundle (see below) the first request under Stryker can pass the 5s
          // default. Stryker sets its own per-mutant timeouts on top of this.
          testTimeout: strykerWorker ? 30_000 : undefined,
          // Pre-bundle every dependency the first request loads. Each test file gets its own isolate
          // that loads the whole app, and all files fetch their modules from one Vite server at once,
          // so a dependency left unbundled (served module by module) pushes every file's first
          // request past the timeout. A dependency of the UI package alone needs the
          // `@workspace/ui > dep` form, since a bare name only resolves from this app. Off under Stryker (`vp run test:mutation`): its sandbox never matches the cached
          // pre-bundle, so Vite re-optimizes mid-run, and the reload hangs requests. Mutants then
          // read as Timeout (counted as killed), hiding survivors. `@base-ui/react` is a website
          // devDependency only so this glob resolves from here; without it nothing is pre-bundled.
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
        // Found by import otherwise, and a dependency discovered mid-run reloads the page under test.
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
