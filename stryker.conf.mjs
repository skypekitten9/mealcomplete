// @ts-check
//
// Stryker configuration. `scripts/mutate-diff.ts` starts every run and supplies the file list
// through `--mutate`. The mutation-testing skill explains how to read the result.
import { availableParallelism } from "node:os";

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: "pnpm",
  testRunner: "vitest",
  // Stryker finds plugins by scanning the node_modules next to its own install. pnpm keeps that
  // directory isolated, so the runner is never found. Resolve it from here instead.
  plugins: [import.meta.resolve("@stryker-mutator/vitest-runner")],
  vitest: {
    // The root config fans out to each workspace package (`test.projects`), so the website keeps
    // its Workers pool.
    configFile: "vite.config.ts",
    // The "related" search walks Vite's import graph, which misses files reached through path
    // aliases and workspace packages. Run the full suite instead; it is a few seconds.
    related: false,
  },
  // Stryker rewrites this tsconfig's paths that point outside the sandbox, through the TypeScript JS
  // API. TypeScript 7 does not ship that API ("parseConfigFileTextToJson is not a function"), and
  // the sandbox is the whole repo, so nothing points outside it. Name a file that does not exist
  // to skip the rewrite.
  tsconfigFile: "stryker-skip-tsconfig-rewrite.json",
  // "json" writes `reports/mutation/mutation.json`, the file the skill queries.
  reporters: ["clear-text", "progress", "html", "json"],
  // "off" runs the full suite per mutant: slower per mutant, but reliable, and the diff-sized file
  // list keeps the count small. Per-test coverage misattributes code that runs in workerd (a
  // module-level constant is credited to whichever test loaded the module first), so filtering by
  // it reports false survivors. The vitest runner ignores "off" and reports coverage anyway;
  // `patches/@stryker-mutator__vitest-runner@10.1.1.patch` makes it respect the setting. Without
  // the patch, a mutant runs ~1 test. Untested code therefore shows as Survived, not NoCoverage.
  coverageAnalysis: "off",
  // Stryker's default (cores - 1), capped at 4. Each runner boots its own Vitest and workerd, and
  // mostly waits on workerd: measured on 16 cores, 15 runners pinned the CPU near 100% and finished
  // only seconds ahead of 4. Small CI runners (2-4 vCPU) still get the default, not oversubscribed.
  concurrency: Math.min(4, Math.max(1, availableParallelism() - 1)),
  // Each runner's first mutant pays the website's cold start, which overruns a budget measured on
  // the warm dry run. A Timeout counts as killed, so a tight budget hides survivors.
  timeoutMS: 20_000,
  // After you fix one survivor, only the mutants that fix can affect are re-run.
  incremental: true,
  incrementalFile: "reports/stryker-incremental.json",
  // Keep empty: `scripts/mutate-diff.ts` supplies the files for each run.
  mutate: [],
  ignorePatterns: [
    // Controls what is copied into the sandbox, not what is mutated. The skill symlinks under
    // .claude/skills point at directories, which the sandbox copy fails on (EISDIR).
    ".claude/**",
    ".agents/**",
    "reports/**",
  ],
  tempDirName: ".stryker-tmp",
};

export default config;
