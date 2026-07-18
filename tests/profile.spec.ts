import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test("profile page loads after login", async ({ page }) => {
  await page.goto("http://localhost:3000/login");
  await page.fill('input[type="email"]', "test@mail.com");
  await page.fill('input[type="password"]', "x");
  await page.click('button[type="submit"]');
  await page.waitForURL(/dashboard/);
  await page.goto("http://localhost:3000/profile");
  await expect(page).toHaveURL(/profile/);
});
