import { test } from "@playwright/test";

test("debug login", async ({ page }) => {
  page.on("response", async (response) => {
    if (response.url().includes("login")) {
      console.log("STATUS:", response.status());
      console.log(await response.text());
    }
  });

  await page.goto("http://localhost:3000/login");

  await page.fill('input[type="email"]', "test@mail.com");
  await page.fill('input[type="password"]', "x");

  await page.click('button[type="submit"]');

  await page.waitForTimeout(5000);
});
