import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test.describe("Protected routes", () => {
  test("redirects unauthenticated users to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("redirects unauthenticated users from /profile to /login", async ({ page }) => {
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login/);
  });

  test("allows authenticated users to reach /dashboard", async ({ page, context }) => {
    await login(context);
    await page.goto("/dashboard");
    await expect(page).not.toHaveURL(/\/login/);
  });

  test("allows authenticated users to reach /profile", async ({ page, context }) => {
    await login(context);
    await page.goto("/profile");
    await expect(page).not.toHaveURL(/\/login/);
  });
});
