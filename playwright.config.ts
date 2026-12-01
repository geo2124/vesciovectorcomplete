import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PORT || "3000";
const EXTERNAL_URL = (process.env.BASE_URL || process.env.PLAYWRIGHT_BASE_URL || "")
  .trim()
  .replace(/\/+$/, "");
const BASE_URL = EXTERNAL_URL || `http://localhost:${PORT}`;
const USE_LOCAL_WEBSERVER =
  !EXTERNAL_URL || /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(EXTERNAL_URL);

export default defineConfig({
  testDir: ".",
  testMatch: ["e2e/**/*.spec.ts", "tests/**/*.spec.ts"],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  ...(USE_LOCAL_WEBSERVER
    ? {
        webServer: {
          command: "npm run dev",
          url: BASE_URL,
          reuseExistingServer: !process.env.CI,
          timeout: 120 * 1000,
          env: {
            ...process.env,
            VITE_E2E_BYPASS_AUTH: "true",
          },
        },
      }
    : {}),
});
