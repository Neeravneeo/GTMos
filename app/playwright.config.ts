import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: "http://127.0.0.1:8788", headless: true },
  webServer: {
    command: "npm run build:ui && npm run test:serve",
    url: "http://127.0.0.1:8788",
    reuseExistingServer: false,
    timeout: 120000,
  },
  reporter: "list",
});
