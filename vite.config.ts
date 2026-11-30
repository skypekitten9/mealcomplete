import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    // Generated and rewritten by drizzle-kit; agent skills are vendored from upstream.
    ignorePatterns: ["apps/website/migrations/meta/**", ".agents/**", ".claude/skills/**"],
  },
  lint: {
    // Vendored agent skills ship template files that aren't meant to compile here.
    ignorePatterns: [".agents/**", ".claude/skills/**"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      "./lint/mealcomplete.js",
    ],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "mealcomplete/no-arbitrary-color": "error",
      "mealcomplete/no-duplicate-sibling-key": "error",
    },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    // Each workspace package runs with its own config (the website needs the Workers pool).
    projects: ["apps/*", "packages/*"],
  },
  run: {
    cache: true,
    tasks: {
      // Diff-based mutation testing with Stryker; see scripts/mutate-diff.ts. Never cached: a cache
      // hit would replay an old report for code that has since changed.
      "test:mutation": { command: "vpx scripts/mutate-diff.ts", cache: false },
    },
  },
});
