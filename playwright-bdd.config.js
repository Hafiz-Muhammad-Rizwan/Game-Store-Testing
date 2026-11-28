const { defineConfig, devices } = require('@playwright/test');
require('dotenv').config();
const { defineBddConfig } = require('playwright-bdd');
const testDir = defineBddConfig({ features: 'tests/features/**/*.feature', steps: 'tests/steps/**/*.js', outputDir: '.features-gen' });
module.exports = defineConfig({
  testDir,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['allure-playwright', { resultsDir: 'allure-results', detail: true, suiteTitle: false }]],
  workers: Number(process.env.PLAYWRIGHT_WORKERS || 1),
  expect: { timeout: 15_000 },
  use: { baseURL: process.env.BASE_URL || 'http://127.0.0.1:3000', headless: process.env.HEADED !== 'true', trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1', url: 'http://127.0.0.1:3000', env: { PLAYWRIGHT_TEST: 'true' }, reuseExistingServer: !process.env.CI, timeout: 120_000 },
});
