import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  workers: 2,
  timeout: 75_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3180",
    launchOptions: { executablePath: process.env.CITTA_CHROMIUM, args: ["--enable-unsafe-swiftshader"] },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3180",
    url: "http://127.0.0.1:3180",
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
  },
});
