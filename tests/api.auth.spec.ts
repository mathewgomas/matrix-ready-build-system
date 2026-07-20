import { test, expect } from "@playwright/test";
import {
  TEST_EMAIL,
  TEST_PASSWORD,
} from "./helpers";

test("login API returns token", async ({ request }) => {
  const response = await request.post(
    "http://localhost:4000/api/auth/login",
    {
      data: {
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      },
    }
  );

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.token).toBeDefined();
});
