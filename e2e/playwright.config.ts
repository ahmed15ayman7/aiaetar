import { defineConfig, devices } from "@playwright/test";

// The end-to-end gate. It drives the real admin and the real public site through Playwright's own Chromium, against
// the local stack scripts/e2e-stack.sh starts: a real API on a throwaway Postgres, seeded by MockDataSeeder.
//
// Nothing here may reach production. Both base URLs are localhost unless the caller overrides them on purpose.
const ADMIN_URL = process.env.ADMIN_URL ?? "http://127.0.0.1:3001";
const WEB_URL = process.env.WEB_URL ?? "http://127.0.0.1:3000";

for (const url of [ADMIN_URL, WEB_URL]) {
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url)) {
    throw new Error(`Refusing to run the end-to-end gate against ${url}: it must be a local stack (127.0.0.1 or localhost).`);
  }
}

export default defineConfig({
  timeout: 180_000,
  expect: { timeout: 15_000 },
  // One worker: the backend accepts each authenticator code once, and the seeded data is shared by every test.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never", outputFolder: "report" }]] : [["list"]],
  use: {
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "admin",
      testDir: "tests/admin",
      use: { ...devices["Desktop Chrome"], baseURL: ADMIN_URL, locale: "ar-EG" },
    },
    {
      name: "web",
      testDir: "tests/web",
      use: { ...devices["Desktop Chrome"], baseURL: WEB_URL },
    },
  ],
});
