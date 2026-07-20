import { test as setup } from "@playwright/test";
import {
  TEST_EMAIL,
  TEST_PASSWORD,
} from "./helpers";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000";

const authFile = "playwright/.auth/user.json";

setup("authenticate", async ({ page }) => {
  console.log({
  TEST_EMAIL,
  TEST_PASSWORD,
});

const res = await page.request.post(
  `${API_URL}/api/auth/login`,
  {
    data: {
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    },
  }
);

  if (!res.ok()) {
    throw new Error(
      `Auth setup failed: ${res.status()} ${await res.text()}`
    );
  }

  const { token } = await res.json();

  await page.goto("/login");

  await page.evaluate(
    (t) => localStorage.setItem("token", t),
    token
  );

  await page.context().storageState({
    path: authFile,
  });
});
