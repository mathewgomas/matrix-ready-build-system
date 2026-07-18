import { test, expect } from "@playwright/test";

test.describe("Protected routes (unauthenticated)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("redirects unauthenticated users to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects unauthenticated users from /profile to /login", async ({ page }) => {
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("Protected routes (authenticated)", () => {
  test("allows authenticated users to reach /dashboard", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).not.toHaveURL(/\/login/);
  });

  test("allows authenticated users to reach /profile", async ({ page }) => {
    await page.goto("/profile");
    await expect(page).not.toHaveURL(/\/login/);
  });
});
