import { cloudflare } from "@cloudflare/vite-plugin";
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

const root = import.meta.dirname;
// Set in each Vitest process that Stryker starts.
const strykerWorker = process.env.STRYKER_MUTATOR_WORKER;

export default defineConfig(async () => ({
  // Resolves the `~/*` alias that shadcn components added to this app import from.
  resolve: { tsconfigPaths: true },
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
    include: ["tests/**/*.test.ts", "app/modules/*/tests/**/*.test.ts"],
    setupFiles: ["./tests/setup.ts"],
    // Without the pre-bundle (see below) the first request under Stryker can pass the 5s default.
    // Stryker sets its own per-mutant timeouts on top of this.
    testTimeout: strykerWorker ? 30_000 : undefined,
    // Pre-bundle the UI package's heaviest dependencies. Otherwise the Workers pool transforms
    // their modules one by one on the first request, which pushes the root route past the timeout.
    // Off under Stryker (`vp run test:mutation`): its sandbox never matches the cached pre-bundle,
    // so Vite re-optimizes mid-run, and the reload hangs requests. Mutants then read as Timeout
    // (counted as killed), hiding survivors.
    deps: {
      optimizer: {
        ssr: {
          enabled: !strykerWorker,
          include: ["lucide-react", "@base-ui/react/*"],
        },
      },
    },
  },
}));
