import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:49202";
export default defineConfig({
  testDir: "./tests/e2e",
  reporter: "list",
  outputDir: "test-results/" + Date.now(),
  workers: 1,
  timeout: process.env.VISUAL_RUN ? 120000 : 60000,
  use: {
    baseURL,
    channel: "chrome",
    viewport: { width: 1920, height: 1080 },
    colorScheme: "light",
    serviceWorkers: "block",
  },
  globalSetup: "./tests/e2e/preview.ts",
});
