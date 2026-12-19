import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  // These tests share a live Lambda deployment and perform real writes.
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 60000 },
  use: {
    baseURL: process.env.CITTA_E2E_URL || "http://127.0.0.1:3182",
    launchOptions: { executablePath: process.env.CITTA_CHROMIUM, args: ["--enable-unsafe-swiftshader"] },
    screenshot: "only-on-failure",
  },
  webServer: process.env.CITTA_E2E_URL ? undefined : {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3182",
    url: "http://127.0.0.1:3182",
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
