import { test } from "@playwright/test";

test("debug login", async ({ page }) => {
  await page.goto("http://localhost:3000/login");

  console.log("URL:", page.url());
  console.log("TITLE:", await page.title());

  const body = await page.locator("body").innerText();

  console.log(body);
});






