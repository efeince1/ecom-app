import type { Config } from 'jest'
import nextJest from 'next/jest.js'

// Every test runs in UTC, like Vercel and GitHub Actions. Set here, before Jest starts its workers:
// on a machine in Istanbul (UTC+3) a date test could otherwise pass by luck.
process.env.TZ = 'UTC'

// Loads next.config.ts and .env files, and compiles TS/JSX with SWC
const createJestConfig = nextJest({ dir: './' })

const config: Config = {
  // Browser-like environment by default (components, the cart hook).
  // Server-side test files switch to Node with a @jest-environment docblock.
  testEnvironment: 'jsdom',

  // Adds jest-dom matchers (toBeInTheDocument, toBeDisabled, ...) to every test file
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],

  // Playwright's e2e tests are not Jest tests (run them with `npm run test:e2e`)
  testPathIgnorePatterns: ['/node_modules/', '/e2e/'],

  moduleNameMapper: {
    // Must match "paths" in tsconfig.json: "@/*" → "./src/*"
    '^@/(.*)$': '<rootDir>/src/$1',
    // See test/empty-module.ts
    '^server-only$': '<rootDir>/test/empty-module.ts',
  },

  // Reset call counts of every mock before each test
  clearMocks: true,

  // Coverage only with `npm run test:coverage`, not on every run
  coverageProvider: 'v8',
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/components/ui/**', // shadcn components: library code, not ours
    '!src/**/*.d.ts',
  ],
}

export default createJestConfig(config)
