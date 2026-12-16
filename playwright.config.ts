import path from 'node:path'
import dotenv from 'dotenv'
import { defineConfig, devices } from '@playwright/test'
import { ADMIN_STATE, CUSTOMER_STATE } from './e2e/helpers/paths'

// Playwright is not Next.js: it does not read .env files by itself.
// .env.local holds the E2E_* test users (see .env.example).
dotenv.config({ path: path.resolve(__dirname, '.env.local'), quiet: true })
dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true })

const BASE_URL = 'http://localhost:3000'

export default defineConfig({
  testDir: './e2e',
  // E2E tests are *.spec.ts; unit tests (*.test.ts) belong to Jest
  testMatch: /.*\.spec\.ts/,

  fullyParallel: true,
  forbidOnly: !!process.env.CI, // a forgotten test.only fails the CI run
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  // "list" prints each test in the terminal; the HTML report opens with `npm run test:e2e:report`
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure', // full recording of every failed test
    screenshot: 'only-on-failure',
  },

  // The dev server compiles each page on its first visit, which can be slow
  expect: { timeout: 10_000 },

  // Start the app before the tests (or reuse the one you already started with `npm run dev`)
  webServer: {
    command: 'npm run dev',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },

  projects: [
    // Logs in once per run and saves the sessions (see e2e/setup)
    {
      name: 'setup',
      testDir: './e2e/setup',
      testMatch: /.*\.setup\.ts/,
      use: { ...devices['Desktop Chrome'] },
      timeout: 60_000,
    },
    {
      name: 'logged-out',
      testDir: './e2e/logged-out',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin',
      testDir: './e2e/admin',
      use: { ...devices['Desktop Chrome'], storageState: ADMIN_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'customer',
      testDir: './e2e/customer',
      use: { ...devices['Desktop Chrome'], storageState: CUSTOMER_STATE },
      dependencies: ['setup'],
    },
    // Phone layout checks. Logged out by default; tests that need the customer set storageState.
    // 360 px is the narrowest common phone width: what fits here fits on larger phones too.
    {
      name: 'mobile',
      testDir: './e2e/mobile',
      testMatch: /.*\.mobile\.spec\.ts/,
      use: { ...devices['Galaxy S8'] },
      dependencies: ['setup'],
    },
  ],
})
