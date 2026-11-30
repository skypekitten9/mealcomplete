import { defineConfig, devices } from "@playwright/test";

const port = 8788;

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: "sh e2e/serve-built-app.sh",
    url: `http://localhost:${port}/health`,
    env: { PORT: String(port), WRANGLER_SEND_METRICS: "false" },
    // Always a fresh server: reusing one could mean an old build or a database a test has changed.
    reuseExistingServer: false,
  },
});
