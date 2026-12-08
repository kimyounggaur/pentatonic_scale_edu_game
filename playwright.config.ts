import { defineConfig, devices } from "@playwright/test";
const systemChromium = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "./e2e",
  timeout: 180_000,
  expect: { timeout: 12_000 },
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:3217",
    reducedMotion: "reduce",
    launchOptions: { executablePath: systemChromium },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "node e2e/static-server.mjs",
    url: "http://127.0.0.1:3217",
    timeout: 20_000,
    reuseExistingServer: true,
  },
});
