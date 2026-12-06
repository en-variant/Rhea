import { expect, test, type Page } from '@playwright/test';

const viewports = [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 1024, height: 768 },
  { width: 853, height: 450 },
  { width: 390, height: 844 },
];

async function openDecide(page: Page) {
  await page.route('**/api/questions', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ source: 'engine' }),
  }));
  const response = await page.request.post('/api/auth/login', {
    data: {
      email: 'decide-layout@example.test',
      password: 'layout-test-password',
      name: 'Layout Test',
      role: 'client',
    },
  });
  expect(response.ok()).toBeTruthy();

  await page.goto('/');
  await page.getByRole('button', { name: 'Vague request' }).click();
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  await expect(page.locator('.decide-question-panel h2')).toBeVisible();
}

test.describe('Decide responsive layout', () => {
  for (const viewport of viewports) {
    test(`${viewport.width}x${viewport.height} keeps the question usable`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openDecide(page);

      const panel = page.locator('.decide-question-panel');
      const heading = panel.locator('h2');
      const panelBox = await panel.boundingBox();
      const headingBox = await heading.boundingBox();
      expect(panelBox).not.toBeNull();
      expect(headingBox).not.toBeNull();
      expect(headingBox!.y).toBeGreaterThanOrEqual(panelBox!.y);
      expect(headingBox!.y + headingBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height);
      await expect(panel).toHaveJSProperty('scrollTop', 0);

      const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(documentWidth).toBeLessThanOrEqual(viewportWidth);

      if (viewport.width >= 1100) {
        const stage = page.locator('.decide-stage-panel');
        await expect(stage).toHaveAttribute('data-stage-open', 'true');
        const stageBox = await stage.boundingBox();
        const optionCards = panel.locator('button[aria-pressed]');
        for (let index = 0; index < await optionCards.count(); index += 1) {
          const optionBox = await optionCards.nth(index).boundingBox();
          expect(optionBox).not.toBeNull();
          expect(optionBox!.x + optionBox!.width).toBeLessThanOrEqual(stageBox!.x + 1);
        }
      }
    });
  }
});

test('stage stays fixed while the question panel scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openDecide(page);

  const stage = page.locator('.decide-stage-panel');
  const questionPanel = page.locator('.decide-question-panel');
  await page.waitForTimeout(700);
  const settledStageBox = await stage.boundingBox();
  const workspaceBox = await page.locator('.decide-workspace').boundingBox();

  await questionPanel.evaluate((element) => { element.scrollTop = 500; });
  await expect.poll(() => questionPanel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

  const scrolledStageBox = await stage.boundingBox();
  expect(scrolledStageBox!.x).toBe(settledStageBox!.x);
  expect(scrolledStageBox!.y).toBe(workspaceBox!.y);
  expect(scrolledStageBox!.height).toBe(workspaceBox!.height);
});

test('resizing clamps by pointer and keyboard and persists after reload', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openDecide(page);
  const separator = page.getByRole('separator', { name: 'Resize preview stage' });

  await separator.focus();
  for (let press = 0; press < 20; press += 1) await page.keyboard.press('ArrowLeft');
  await expect(separator).toHaveAttribute('aria-valuenow', '60');
  for (let press = 0; press < 30; press += 1) await page.keyboard.press('ArrowRight');
  await expect(separator).toHaveAttribute('aria-valuenow', '28');

  const handle = await separator.boundingBox();
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + 40);
  await page.mouse.down();
  await page.mouse.move(handle!.x - 120, handle!.y + 40, { steps: 8 });
  await page.mouse.up();
  const resizedWidth = Number(await separator.getAttribute('aria-valuenow'));
  expect(resizedWidth).toBeGreaterThan(28);
  expect(resizedWidth).toBeLessThanOrEqual(60);

  await page.reload();
  await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  await expect(page.getByRole('separator', { name: 'Resize preview stage' }))
    .toHaveAttribute('aria-valuenow', String(resizedWidth));
});

test('Escape closes and restores option focus; the edge tab reopens the stage', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openDecide(page);
  const option = page.locator('.decide-question-panel button[aria-pressed]').first();
  await option.focus();
  await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'false');
  await expect(option).toBeFocused();

  await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  await page.getByRole('button', { name: 'Close preview stage' }).click();
  await expect(page.getByRole('button', { name: 'Reopen preview stage' })).toBeVisible();
  await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
});

test('small screens use the keyboard-operable 35, 70, and 100 percent sheet snaps', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDecide(page);

  const option = page.locator('.decide-question-panel button[aria-pressed]').first();
  await option.focus();
  const stage = page.locator('.decide-stage-panel');
  await expect(stage).toHaveAttribute('data-stage-open', 'true');
  const handle = page.getByRole('button', { name: /Expand preview sheet/ });
  await expect(handle).toHaveAttribute('aria-label', 'Expand preview sheet; current height 35 percent');
  await handle.press('Enter');
  await expect(handle).toHaveAttribute('aria-label', 'Expand preview sheet; current height 70 percent');
  await handle.press('Enter');
  await expect(handle).toHaveAttribute('aria-label', 'Expand preview sheet; current height 100 percent');
});

test('records an open, resize, close, and reopen walkthrough', async ({ browser }, testInfo) => {
    test.setTimeout(60_000);
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1.5,
      recordVideo: {
        dir: testInfo.outputPath('decide-layout-video'),
        size: { width: 1920, height: 1080 },
      },
    });
    const page = await context.newPage();
    await openDecide(page);
    await page.waitForTimeout(6_000);

    const separator = page.getByRole('separator', { name: 'Resize preview stage' });
    const box = await separator.boundingBox();
    await page.mouse.move(box!.x + 5, box!.y + 50);
    await page.mouse.down();
    await page.mouse.move(box!.x - 130, box!.y + 50, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(6_000);

    const wider = await separator.boundingBox();
    await page.mouse.move(wider!.x + 5, wider!.y + 50);
    await page.mouse.down();
    await page.mouse.move(wider!.x + 130, wider!.y + 50, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(6_000);

    await page.getByRole('button', { name: 'Close preview stage' }).click();
    await page.waitForTimeout(6_000);
    await page.getByRole('button', { name: 'Reopen preview stage' }).click();
    await page.waitForTimeout(6_000);
    await context.close();
});
