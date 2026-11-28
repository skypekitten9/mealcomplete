import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    // Generated and rewritten by drizzle-kit.
    ignorePatterns: ["apps/website/migrations/meta/**"],
  },
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    // Each workspace package runs with its own config (the website needs the Workers pool).
    projects: ["apps/*", "packages/*"],
  },
  run: {
    cache: true,
  },
});
