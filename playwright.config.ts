import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

// Guarantee E2E is set in the test runner environment immediately
process.env.E2E = 'true';

// Load .env.e2e if present, otherwise fallback to standard .env
dotenv.config({ path: '.env.e2e' });
dotenv.config();

const databaseUrl =
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/matrix_zqsq?schema=public';

export default defineConfig({
  workers: 1,
  timeout: 60 * 1000,
  expect: {
    timeout: 10 * 1000,
  },
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    headless: true,
    actionTimeout: 15 * 1000,
    navigationTimeout: 45 * 1000,
  },

  webServer: [
    {
      command: 'pnpm --filter api dev',
      cwd: 'apps/api',
      url: 'http://127.0.0.1:4000/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { E2E: 'true' },
    },
    {
      command: 'pnpm --filter web dev',
      cwd: 'apps/web',
      url: 'http://127.0.0.1:3001',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        E2E: 'true',
      },
    },
  ],

  projects: [
    {
      name: 'setup-free',
      testMatch: /free\.setup\.ts/,
    },
    {
      name: 'setup-pro',
      testMatch: /pro\.setup\.ts/,
    },
    {
      name: 'setup-admin',
      testMatch: /admin\.setup\.ts/,
    },
    {
      name: 'smoke',
      testMatch: ['tests/smoke/**/*.spec.ts'],
    },
    {
      name: 'free',
      testMatch: ['tests/shared/**/*.spec.ts', 'tests/free/**/*.spec.ts'],
      dependencies: ['setup-free'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/free.json',
      },
    },
    {
      name: 'pro',
      testMatch: ['tests/shared/**/*.spec.ts', 'tests/pro/**/*.spec.ts'],
      dependencies: ['setup-pro'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/pro.json',
      },
    },
    {
      name: 'admin',
      testMatch: ['tests/shared/**/*.spec.ts', 'tests/admin/**/*.spec.ts'],
      dependencies: ['setup-admin'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'playwright/.auth/admin.json',
      },
    },
  ],
});
