import dotenv from 'dotenv';
import { defineConfig, devices } from '@playwright/test';

dotenv.config({ path: '.env.e2e' });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL missing in .env.e2e');
}

export default defineConfig({
  webServer: [
    {
      command: 'pnpm --filter api dev',
      url: 'http://localhost:4000',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
      env: {
        ...process.env,
        JWT_SECRET: process.env.JWT_SECRET,
        DATABASE_URL: process.env.DATABASE_URL,
        NODE_ENV: 'test',
      },
    },
    {
      command: 'pnpm --filter web dev',
      url: 'http://localhost:3000',
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
  testDir: './tests',
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    headless: true,
  },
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
        storageState: 'playwright/.auth/free.json',
      },
    },

    {
      name: 'pro',
      testMatch: ['tests/shared/**/*.spec.ts', 'tests/pro/**/*.spec.ts'],
      dependencies: ['setup-pro'],
      use: {
        storageState: 'playwright/.auth/pro.json',
      },
    },
  ],
});
