import { defineConfig } from "@playwright/test";

// End-to-end against a running backend (Development, seeded) and this app. Start both first (see README); the
// refresh test needs the backend's access tokens shortened: Jwt__AccessTokenMinutes=1.
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  workers: 1,
  use: { baseURL: process.env.ADMIN_URL ?? "http://localhost:3001", trace: "off" },
});
