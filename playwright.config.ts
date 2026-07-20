import { defineConfig, devices } from "@playwright/test";

console.log("[CONFIG DEBUG] DATABASE_URL:", process.env.DATABASE_URL);
console.log("[CONFIG DEBUG] JWT_SECRET set:", !!process.env.JWT_SECRET);

export default defineConfig({
  webServer: [
    {
  command: "pnpm --filter api dev",
  url: "http://localhost:4000",
  reuseExistingServer: !process.env.CI,
  timeout: 120 * 1000,
  env: {
  ...process.env,
  JWT_SECRET: process.env.JWT_SECRET || "ci_test_secret",
  DATABASE_URL:
    process.env.DATABASE_URL ||
    "postgresql://myapp_user:ci_password@localhost:5432/myapp",
  NODE_ENV: "test",
},
},
      {
    command: "pnpm --filter web dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
    env: {
      ...process.env,
    },
  },
],
testDir: "./tests",
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    headless: true,
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "playwright/.auth/user.json",
      },
      dependencies: ["setup"],
    },
  ],
});
