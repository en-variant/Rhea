import path from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

async function openDecide(page: Page) {
  await page.route('**/api/questions', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ source: 'engine' }),
  }));
  const response = await page.request.post('/api/auth/login', {
    data: {
      email: 'stage-camera@example.test',
      password: 'stage-camera-test-password',
      name: 'Stage Camera Test',
      role: 'client',
    },
  });
  expect(response.ok()).toBeTruthy();

  await page.goto('/');
  await page.getByRole('button', { name: 'Vague request' }).click();
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  await expect(page.locator('.decide-question-panel h2')).toContainText('pages');
}

async function capturePhase(page: Page, phase: string) {
  await expect(page.locator(`[data-camera-phase="${phase}"]`)).toBeVisible();
  await page.screenshot({
    path: path.resolve('e2e/screenshots', `mini-page-${phase}.png`),
    fullPage: false,
  });
}

async function closeContext(context: BrowserContext) {
  await context.close();
}

test('zooms the mini page into its live example and shows a process strip', async ({ browser }, testInfo) => {
  test.setTimeout(60_000);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
    recordVideo: {
      dir: testInfo.outputPath('stage-camera-video'),
      size: { width: 1920, height: 1080 },
    },
  });
  const page = await context.newPage();
  await openDecide(page);

  const camera = page.locator('[data-camera-phase]');
  await capturePhase(page, 'overview');
  await expect(camera).toHaveAttribute('data-camera-phase', 'zooming');
  await capturePhase(page, 'zooming');
  await expect(camera).toHaveAttribute('data-camera-phase', 'live', { timeout: 5_000 });
  await capturePhase(page, 'live');
  await page.waitForTimeout(5_000);

  await page.getByRole('button', { name: /Jump to question \d+, Who provides the text/ }).click();
  await expect(page.locator('.decide-stage-panel')).toContainText('Adds time');
  await expect(page.locator('.decide-stage-panel')).toContainText('Freelancer');
  await page.waitForTimeout(8_000);

  await page.getByRole('button', { name: 'Close preview stage' }).click();
  await page.waitForTimeout(3_000);
  await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  await page.waitForTimeout(10_000);
  await page.waitForTimeout(5_000);
  await closeContext(context);
});
