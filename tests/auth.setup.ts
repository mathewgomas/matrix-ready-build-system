import { test as setup } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TEST_EMAIL = process.env.TEST_USER_EMAIL || "free@demo.com";
const TEST_PASSWORD = process.env.TEST_USER_PASSWORD || "123456";

const authFile = "playwright/.auth/user.json";

setup("authenticate", async ({ page }) => {
  const res = await page.request.post(`${API_URL}/api/auth/login`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD },
  });
  if (!res.ok()) {
    throw new Error(`Auth setup failed: ${res.status()} ${await res.text()}`);
  }
  const { token } = await res.json();

  // Visit the app so we have an origin to attach localStorage to,
  // matching what the real login flow does client-side.
  await page.goto("/login");
  await page.evaluate((t) => localStorage.setItem("token", t), token);

  await page.context().storageState({ path: authFile });
});
