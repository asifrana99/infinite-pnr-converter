import { defineConfig } from "@playwright/test";
import local from "./playwright.config";

/** `npm run check:live`: the read-only hotel page checks against the live website. Set LIVE_URL for another address. */
export default defineConfig({
  ...local,
  testMatch: "hotels-live.spec.ts",
  webServer: undefined,
  use: { ...local.use, baseURL: process.env.LIVE_URL || "https://infinite-pnr-converter.vercel.app" },
});
