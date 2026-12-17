import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * End-to-end smoke tests against the production build (`npm run build` first). The hotel finder's demo hotels exist
 * only in development, so e2e/hotels.spec.ts also uses a development server; stop your own `npm run dev` first,
 * because Next.js allows one per folder.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: `npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: "npx next dev -p 3101",
      url: "http://localhost:3101/hotels/makkah",
      env: { HOTELS_DEMO_ONLY: "1" },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
