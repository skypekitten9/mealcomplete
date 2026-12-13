import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: ["apps/website/migrations/meta/**", ".agents/**", ".claude/skills/**"],
  },
  lint: {
    ignorePatterns: [".agents/**", ".claude/skills/**"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      "./lint/mealcomplete.js",
    ],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "mealcomplete/no-arbitrary-color": "error",
      "mealcomplete/no-duplicate-sibling-key": "error",
      "mealcomplete/no-comments": "error",
      "mealcomplete/no-cursor-utility": "error",
      "mealcomplete/guard-disabled-interaction": "error",
    },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    teardownTimeout: 2_000,
    projects: ["apps/*", "packages/*", { test: { name: "lint", include: ["lint/**/*.test.ts"] } }],
  },
  run: {
    cache: true,
    tasks: {
      check: { command: "vp check", dependsOn: ["website#typegen"], cache: false },
      "test:mutation": { command: "vpx scripts/mutate-diff.ts", cache: false },
    },
  },
});
