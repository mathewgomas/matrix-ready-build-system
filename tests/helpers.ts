import { expect, type BrowserContext } from "@playwright/test";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
export const TEST_EMAIL =
  process.env.TEST_USER_EMAIL || "free@demo.com";

export const TEST_PASSWORD =
  process.env.TEST_USER_PASSWORD || "123456";

export async function login(context: BrowserContext) {
  const res = await context.request.post(`${API_URL}/api/auth/login`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
}
