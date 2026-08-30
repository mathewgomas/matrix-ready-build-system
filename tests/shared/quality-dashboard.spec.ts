import { test, expect } from '@playwright/test';

test.describe('AI Quality Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/quality');

    await expect(page.locator('h1')).toContainText('AI Quality & Token Observability');
  });

  test('renders dashboard header', async ({ page }) => {
    await expect(page.getByText('AI Quality & Token Observability')).toBeVisible();

    await expect(page.getByText('Live Inference Stream')).toBeVisible();
  });

  test('renders KPI cards', async ({ page }) => {
    const cards = [
      'Time to First Token (TTFT)',
      'Guardrail Trip Rate',
      'Hallucination Index',
      'Estimated Cost',
    ];

    for (const card of cards) {
      await expect(page.getByText(card)).toBeVisible();
    }
  });

  test('renders inference traces table', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Live Inference Traces' })).toBeVisible();

    const headers = [
      'Trace ID',
      'Model',
      'TTFT',
      'Tokens (Prompt/Comp)',
      'Speed',
      'Cost',
      'Status / Guardrails',
    ];

    for (const header of headers) {
      await expect(page.locator('table')).toContainText(header);
    }
  });

  test('shows refresh button', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Refresh Feed' })).toBeVisible();
  });
});
