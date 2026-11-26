import { defineConfig, devices } from "@playwright/test";

const PORT = 3101;
const MOCK_PORT = 3199;
// En CI se instala el Chromium de Playwright (`npx playwright install chromium`).
// En local se puede reutilizar el del sistema: CHROME_PATH=/usr/bin/chromium npm run test:e2e
const executablePath = process.env.CHROME_PATH || undefined;

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    launchOptions: { executablePath },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    // API de mentira (planes, horarios y leads): el sitio la consume igual que a la real.
    { command: "node tests/mock-api.mjs", url: `http://localhost:${MOCK_PORT}/public/v1/plans`, reuseExistingServer: !process.env.CI, timeout: 20_000 },
    {
      command: `npm run build && npm run start -- -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
      env: { NEXT_PUBLIC_SITE_URL: "https://bluehouse.test", API_URL: `http://localhost:${MOCK_PORT}` },
    },
  ],
});
