import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

dotenv.config({ path: '.env.e2e' });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL missing in .env.e2e');
}

export default defineConfig({
  workers: 1,
  timeout: 45 * 1000,
  expect: {
    timeout: 10 * 1000,
  },
  use: {
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    headless: true,
    actionTimeout: 15 * 1000,
    navigationTimeout: 30 * 1000,
  },
  webServer: [
    {
      command: 'pnpm --filter api dev',
      url: 'http://127.0.0.1:4000/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    {
      command: 'pnpm --filter web dev',
      url: 'http://127.0.0.1:3001/login',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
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
  ],
});
