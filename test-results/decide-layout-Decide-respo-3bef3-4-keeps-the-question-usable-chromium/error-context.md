# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: decide-layout.spec.ts >> Decide responsive layout >> 390x844 keeps the question usable
- Location: e2e/decide-layout.spec.ts:36:5

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "http://localhost:3000/", waiting until "load"

```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | 
  3   | const viewports = [
  4   |   { width: 1440, height: 900 },
  5   |   { width: 1280, height: 720 },
  6   |   { width: 1024, height: 768 },
  7   |   { width: 853, height: 450 },
  8   |   { width: 390, height: 844 },
  9   | ];
  10  | 
  11  | async function openDecide(page: Page) {
  12  |   await page.route('**/api/questions', (route) => route.fulfill({
  13  |     status: 200,
  14  |     contentType: 'application/json',
  15  |     body: JSON.stringify({ source: 'engine' }),
  16  |   }));
  17  |   const response = await page.request.post('/api/auth/login', {
  18  |     data: {
  19  |       email: 'decide-layout@example.test',
  20  |       password: 'layout-test-password',
  21  |       name: 'Layout Test',
  22  |       role: 'client',
  23  |     },
  24  |   });
  25  |   expect(response.ok()).toBeTruthy();
  26  | 
> 27  |   await page.goto('/');
      |              ^ Error: page.goto: Test timeout of 30000ms exceeded.
  28  |   await page.getByRole('button', { name: 'Vague request' }).click();
  29  |   await page.getByRole('button', { name: 'Review my request' }).click();
  30  |   await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  31  |   await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  32  | }
  33  | 
  34  | test.describe('Decide responsive layout', () => {
  35  |   for (const viewport of viewports) {
  36  |     test(`${viewport.width}x${viewport.height} keeps the question usable`, async ({ page }) => {
  37  |       await page.setViewportSize(viewport);
  38  |       await openDecide(page);
  39  | 
  40  |       const panel = page.locator('.decide-question-panel');
  41  |       const heading = panel.locator('h2');
  42  |       const panelBox = await panel.boundingBox();
  43  |       const headingBox = await heading.boundingBox();
  44  |       expect(panelBox).not.toBeNull();
  45  |       expect(headingBox).not.toBeNull();
  46  |       expect(headingBox!.y).toBeGreaterThanOrEqual(panelBox!.y);
  47  |       expect(headingBox!.y + headingBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height);
  48  |       await expect(panel).toHaveJSProperty('scrollTop', 0);
  49  | 
  50  |       const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  51  |       const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  52  |       expect(documentWidth).toBeLessThanOrEqual(viewportWidth);
  53  | 
  54  |       if (viewport.width >= 1100) {
  55  |         const stage = page.locator('.decide-stage-panel');
  56  |         await expect(stage).toHaveAttribute('data-stage-open', 'true');
  57  |         const stageBox = await stage.boundingBox();
  58  |         const optionCards = panel.locator('button[aria-pressed]');
  59  |         for (let index = 0; index < await optionCards.count(); index += 1) {
  60  |           const optionBox = await optionCards.nth(index).boundingBox();
  61  |           expect(optionBox).not.toBeNull();
  62  |           expect(optionBox!.x + optionBox!.width).toBeLessThanOrEqual(stageBox!.x + 1);
  63  |         }
  64  |       }
  65  |     });
  66  |   }
  67  | });
  68  | 
  69  | test('stage stays fixed while the question panel scrolls', async ({ page }) => {
  70  |   await page.setViewportSize({ width: 1280, height: 720 });
  71  |   await openDecide(page);
  72  | 
  73  |   const stage = page.locator('.decide-stage-panel');
  74  |   const questionPanel = page.locator('.decide-question-panel');
  75  |   await page.waitForTimeout(700);
  76  |   const settledStageBox = await stage.boundingBox();
  77  |   const workspaceBox = await page.locator('.decide-workspace').boundingBox();
  78  | 
  79  |   await questionPanel.evaluate((element) => { element.scrollTop = 500; });
  80  |   await expect.poll(() => questionPanel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  81  | 
  82  |   const scrolledStageBox = await stage.boundingBox();
  83  |   expect(scrolledStageBox!.x).toBe(settledStageBox!.x);
  84  |   expect(scrolledStageBox!.y).toBe(workspaceBox!.y);
  85  |   expect(scrolledStageBox!.height).toBe(workspaceBox!.height);
  86  | });
  87  | 
  88  | test('resizing clamps by pointer and keyboard and persists after reload', async ({ page }) => {
  89  |   await page.setViewportSize({ width: 1280, height: 720 });
  90  |   await openDecide(page);
  91  |   const separator = page.getByRole('separator', { name: 'Resize preview stage' });
  92  | 
  93  |   await separator.focus();
  94  |   for (let press = 0; press < 20; press += 1) await page.keyboard.press('ArrowLeft');
  95  |   await expect(separator).toHaveAttribute('aria-valuenow', '60');
  96  |   for (let press = 0; press < 30; press += 1) await page.keyboard.press('ArrowRight');
  97  |   await expect(separator).toHaveAttribute('aria-valuenow', '28');
  98  | 
  99  |   const handle = await separator.boundingBox();
  100 |   await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + 40);
  101 |   await page.mouse.down();
  102 |   await page.mouse.move(handle!.x - 120, handle!.y + 40, { steps: 8 });
  103 |   await page.mouse.up();
  104 |   const resizedWidth = Number(await separator.getAttribute('aria-valuenow'));
  105 |   expect(resizedWidth).toBeGreaterThan(28);
  106 |   expect(resizedWidth).toBeLessThanOrEqual(60);
  107 | 
  108 |   await page.reload();
  109 |   await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  110 |   await expect(page.getByRole('separator', { name: 'Resize preview stage' }))
  111 |     .toHaveAttribute('aria-valuenow', String(resizedWidth));
  112 | });
  113 | 
  114 | test('Escape closes and restores option focus; the edge tab reopens the stage', async ({ page }) => {
  115 |   await page.setViewportSize({ width: 1280, height: 720 });
  116 |   await openDecide(page);
  117 |   const option = page.locator('.decide-question-panel button[aria-pressed]').first();
  118 |   await option.focus();
  119 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  120 |   await page.keyboard.press('Escape');
  121 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'false');
  122 |   await expect(option).toBeFocused();
  123 | 
  124 |   await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  125 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  126 |   await page.getByRole('button', { name: 'Close preview stage' }).click();
  127 |   await expect(page.getByRole('button', { name: 'Reopen preview stage' })).toBeVisible();
```