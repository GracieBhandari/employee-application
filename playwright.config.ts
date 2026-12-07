// Settings for Playwright, the tool that runs our browser tests.
// It opens a real browser and clicks through the app like a person would.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  // The browser tests share one database, so run them one at a time.
  workers: 1,
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure", // saves a step-by-step recording when a test fails
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Start the app before the tests (or reuse it if it is already running).
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
