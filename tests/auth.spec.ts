import { test, expect } from "@playwright/test";
test.use({ storageState: { cookies: [], origins: [] } });

test("user can login", async ({ page }) => {
  await page.goto("http://localhost:3000/login");

  await page.fill('input[type="email"]', "free@demo.com");
  await page.fill('input[type="password"]', "123456");

  page.on("response", async (response) => {
    if (response.url().includes("/api/auth/login")) {
      console.log("STATUS:", response.status());
      console.log("BODY:", await response.text());
    }
  });

  await page.click('button[type="submit"]');

  await page.waitForTimeout(3000);
});
