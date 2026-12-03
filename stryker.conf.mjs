// @ts-check
import { availableParallelism } from "node:os";

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: "pnpm",
  testRunner: "vitest",
  plugins: [import.meta.resolve("@stryker-mutator/vitest-runner")],
  vitest: {
    configFile: "vite.config.ts",
    related: false,
  },
  tsconfigFile: "stryker-skip-tsconfig-rewrite.json",
  reporters: ["clear-text", "progress", "html", "json"],
  coverageAnalysis: "off",
  concurrency: Math.min(12, Math.max(1, availableParallelism() - 1)),
  timeoutMS: 20_000,
  incremental: true,
  incrementalFile: "reports/stryker-incremental.json",
  mutate: [],
  ignorePatterns: [".claude/**", ".agents/**", "reports/**"],
  tempDirName: ".stryker-tmp",
};

export default config;
