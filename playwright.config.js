// @ts-check
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({path:'.env'});
/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  snapshotDir:'./data/',
  testDir: './tests',
  globalTeardown: './global-teardown.js',
  /* Time limit for one whole test. It has no effect inside `use`. */
  timeout: 60 * 1000,
  /* Run tests in files in parallel */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 1 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : 2,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    geolocation: {
      latitude: 51.5074,
      longitude: 0.1278,
    },
    permissions: ['geolocation'],
    actionTimeout: 10 * 1000,
    navigationTimeout: 10 * 1000,
    /* CI runners have no display, so a headed browser cannot start there. */
    headless: !!process.env.CI,
    /* Base URL to use in actions like `await page.goto('')`. */
    // baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'setup-ui',
      testMatch: 'auth.setup.js',
      use:{baseURL: process.env.UI_BASE_URL,
      }
    },
    {
      name: 'e2e-tests',
      testMatch: 'e2e.spec.js',
      dependencies: ['setup-ui'],
      use:{...devices['Desktop Chrome'], baseURL: process.env.UI_BASE_URL, storageState: 'playwright/.auth/storageState.json'}
    },
    {
      name: 'visual-regression',
      testMatch: 'visualRegression.spec.js',
      dependencies: ['setup-ui'],
      use:{baseURL: process.env.UI_BASE_URL, storageState: 'playwright/.auth/storageState.json'}
    },
    {
      name:'api-tests',
      testMatch:'api.spec.js',
      use:{baseURL: process.env.API_BASE_URL}
    },
    {
      name:'api-negative',
      testMatch:'apiNegative.spec.js',
      use:{baseURL: process.env.API_BASE_URL}
    },
    {
      name:'api-security',
      testMatch:'apiSecurity.spec.js',
      use:{baseURL: process.env.API_BASE_URL}
    }
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});

