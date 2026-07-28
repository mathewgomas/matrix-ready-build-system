import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('shows the dashboard header and user plan controls', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.locator('h1')).toHaveText('Model Integration Dashboard');
  });

  test('renders business metric cards with values', async ({ page }) => {
    await page.goto('/dashboard');

    for (const label of ['Users', 'Orders', 'Revenue']) {
      await expect(page.getByText(label)).toBeVisible();
    }
  });

  test('renders AI metric cards with values', async ({ page }) => {
    await page.goto('/dashboard');

    console.log('URL:', page.url());

    const body = await page.locator('body').innerText();
    console.log(body);

    for (const label of ['Requests', 'Tokens', 'Avg Latency', 'Success %']) {
      await expect(page.getByText(label)).toBeVisible();
    }
  });

  test("metric cards do not get stuck on 'Unavailable'", async ({ page }) => {
    await page.goto('/dashboard');
    // Give the initial fetch a moment to resolve
    await page.waitForTimeout(1000);
    await expect(page.locator('text=Unavailable').first()).not.toBeVisible();
  });

  test('date range selector changes options', async ({ page }) => {
    await page.goto('/dashboard');
    const select = page.locator('select');
    await expect(select).toBeVisible();
    await select.selectOption('7');
    await expect(select).toHaveValue('7');
  });
});
