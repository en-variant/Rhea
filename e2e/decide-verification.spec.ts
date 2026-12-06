import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const viewports = {
  'viewport-1440x900': { width: 1440, height: 900 },
  'viewport-1280x720': { width: 1280, height: 720 },
  'viewport-1024x768': { width: 1024, height: 768 },
  'viewport-853x450': { width: 853, height: 450 },
  'viewport-768x1024': { width: 768, height: 1024 },
  'viewport-390x844': { width: 390, height: 844 },
} as const;

type ViewportProject = keyof typeof viewports;

const screenshotsDir = path.resolve('e2e/screenshots');
const videosDir = path.resolve('e2e/videos');

async function enterPaste(page: Page) {
  await page.route('**/api/questions', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ source: 'engine' }),
  }));
  const response = await page.request.post('/api/auth/login', {
    data: {
      email: 'decide-verification@example.test',
      password: 'decide-verification-password',
      name: 'Verification',
      role: 'client',
    },
  });
  expect(response.ok()).toBeTruthy();
  await page.goto('/');
  await page.getByRole('button', { name: 'Vague request' }).click();
  await expect(page.getByLabel('Client project request')).toBeVisible();
}

async function ensureStageOpen(page: Page) {
  const stage = page.locator('.decide-stage-panel');
  if (await stage.getAttribute('data-stage-open') !== 'true') {
    await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  }
  await expect(stage).toHaveAttribute('data-stage-open', 'true');
  await expect(stage).toBeVisible();
  return stage;
}

async function assertNoHorizontalOverflow(page: Page) {
  const { clientWidth, scrollWidth } = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function collectAccessibilityViolations(page: Page, state: string) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations.map((violation) =>
    `${state}: ${violation.id} (${violation.impact}) — ${violation.nodes.map((node) =>
      `${node.target.join(' ')}: ${node.any.map((check) => check.message).join('; ')}`
    ).join(' | ')}`
  );
}

async function saveFullPage(page: Page, viewportName: string, screenName: string) {
  const directory = path.join(screenshotsDir, viewportName);
  await mkdir(directory, { recursive: true });
  await page.screenshot({
    path: path.join(directory, `${screenName}.png`),
    fullPage: true,
    animations: 'disabled',
  });
}

function getViewport(testInfo: TestInfo) {
  return viewports[testInfo.project.name as ViewportProject];
}

async function waitForMotion(page: Page, milliseconds = 800) {
  await page.waitForTimeout(milliseconds);
}

test('captures all workflow screens and checks responsive layout and accessibility', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const viewport = getViewport(testInfo);
  const viewportName = testInfo.project.name.replace(/^viewport-/, '');
  const accessibilityViolations = [];
  await enterPaste(page);

  await assertNoHorizontalOverflow(page);
  await saveFullPage(page, viewportName, 'paste');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Paste`));

  await page.getByRole('button', { name: 'Review my request' }).click();
  await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
  await assertNoHorizontalOverflow(page);
  await saveFullPage(page, viewportName, 'review');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Review`));

  await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  const questionPanel = page.locator('.decide-question-panel');
  const questionHeading = questionPanel.locator('h2');
  await expect(questionHeading).toBeVisible();
  await expect.poll(() => questionPanel.evaluate((panel) => panel.scrollTop)).toBe(0);
  const [panelBox, headingBox] = await Promise.all([
    questionPanel.boundingBox(),
    questionHeading.boundingBox(),
  ]);
  expect(panelBox).not.toBeNull();
  expect(headingBox).not.toBeNull();
  expect(headingBox!.y).toBeGreaterThanOrEqual(panelBox!.y);
  expect(headingBox!.y + headingBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height);

  const stage = await ensureStageOpen(page);
  await waitForMotion(page);
  const workspace = page.locator('.decide-workspace');
  const [stageBox, workspaceBox] = await Promise.all([
    stage.boundingBox(),
    workspace.boundingBox(),
  ]);
  expect(stageBox).not.toBeNull();
  expect(workspaceBox).not.toBeNull();
  expect(Math.abs(stageBox!.height - workspaceBox!.height)).toBeLessThanOrEqual(1);

  if (viewport.width >= 1100) {
    const optionCards = questionPanel.locator('button[aria-pressed]');
    for (let index = 0; index < await optionCards.count(); index += 1) {
      const optionBox = await optionCards.nth(index).boundingBox();
      expect(optionBox).not.toBeNull();
      expect(optionBox!.x + optionBox!.width).toBeLessThanOrEqual(stageBox!.x + 1);
    }
  }

  await assertNoHorizontalOverflow(page);
  await saveFullPage(page, viewportName, 'decide-stage-open');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with Preview open`));
  const firstOption = questionPanel.locator('button[aria-pressed]').first();
  await firstOption.focus();
  await expect(stage).toHaveAttribute('data-stage-mode', 'previewing');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with option previewing`));
  await stage.locator('h2').focus();
  await expect(stage).toHaveAttribute('data-stage-mode', 'explaining');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide explaining`));

  await page.getByRole('tab', { name: 'Site so far' }).click();
  await expect(page.getByRole('heading', { name: 'Your site so far' })).toBeVisible();
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with Site so far open`));
  await page.getByRole('tab', { name: 'Preview' }).click();
  const optionCards = questionPanel.locator('button[aria-pressed]');
  await optionCards.nth(0).focus();
  await page.keyboard.press('Enter');
  await optionCards.nth(1).focus();
  await page.keyboard.press('Enter');
  await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide compare mode`));

  await page.getByRole('button', { name: 'Close preview stage' }).click();
  await expect(stage).toHaveAttribute('data-stage-open', 'false');
  const edgeTab = page.getByRole('button', { name: 'Reopen preview stage' });
  await expect(edgeTab).toBeVisible();
  await assertNoHorizontalOverflow(page);
  await saveFullPage(page, viewportName, 'decide-stage-closed');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with stage closed`));

  await page.getByRole('button', { name: 'View brief' }).click();
  await expect(page.getByRole('heading', { name: 'Built strictly from confirmed facts.' })).toBeVisible();
  await assertNoHorizontalOverflow(page);
  const colourToggle = page.getByRole('button', { name: 'Check without colour' });
  await expect(colourToggle).toBeVisible();
  await saveFullPage(page, viewportName, 'brief');
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Brief`));
  await colourToggle.focus();
  await page.keyboard.press('Enter');
  await expect(colourToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('To be confirmed').first()).toBeVisible();
  accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Brief without colour`));
  expect(accessibilityViolations, `${viewportName} axe violations`).toEqual([]);
});

test('stage visual regression: full page, zoomed region, and compare mode', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'viewport-1280x720', 'Visual baselines use the 1280x720 viewport.');
  await enterPaste(page);
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  const stage = await ensureStageOpen(page);
  const skipIntro = page.getByRole('button', { name: 'Skip intro' });
  if (await skipIntro.isVisible()) await skipIntro.click();
  await expect(page.locator('[data-camera-phase="live"]')).toBeVisible();
  await page.getByRole('button', { name: 'Back to full page' }).click();
  await expect(page.locator('[data-camera-phase="overview"]')).toBeVisible();
  await expect(stage).toHaveScreenshot('stage-full-page.png', { maxDiffPixelRatio: 0.02 });

  await page.getByRole('button', { name: 'Skip intro' }).click();
  await expect(page.locator('[data-camera-phase="live"]')).toBeVisible();
  await expect(stage).toHaveScreenshot('stage-zoomed-region.png', { maxDiffPixelRatio: 0.02 });

  const optionCards = page.locator('.decide-question-panel button[aria-pressed]');
  await optionCards.nth(0).click();
  await optionCards.nth(1).click();
  await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  await expect(stage.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  await expect(stage).toHaveScreenshot('stage-compare-mode.png', { maxDiffPixelRatio: 0.02 });
});

test('keyboard-only flow and status readability', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'viewport-1440x900', 'Keyboard-only flow runs at 1440x900.');
  await enterPaste(page);

  const request = page.getByLabel('Client project request');
  await request.focus();
  await page.keyboard.insertText('Build a website for my bakery.');
  const review = page.getByRole('button', { name: 'Review my request' });
  await review.focus();
  await page.keyboard.press('Enter');

  const ask = page.getByRole('button', { name: 'Ask me the right questions' });
  await ask.focus();
  await page.keyboard.press('Enter');
  const option = page.locator('.decide-question-panel button[aria-pressed]').first();
  await option.focus();
  await page.keyboard.press('Enter');

  const choose = page.getByRole('button', { name: 'Choose this' }).first();
  await expect(choose).toBeVisible();
  await choose.focus();
  await page.keyboard.press('Enter');
  const viewBrief = page.getByRole('button', { name: 'View brief' });
  await viewBrief.focus();
  await page.keyboard.press('Enter');

  const colourToggle = page.getByRole('button', { name: 'Check without colour' });
  await colourToggle.focus();
  await page.keyboard.press('Enter');
  await expect(colourToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('To be confirmed').first()).toBeVisible();
  const violations = await collectAccessibilityViolations(page, 'Keyboard-only Brief without colour');
  test.info().annotations.push({
    type: 'axe',
    description: violations.join(', ') || 'No violations',
  });
});

async function recordGoldenPath(browser: Browser, testInfo: TestInfo, width: number, height: number) {
  const viewportName = `${width}x${height}`;
  await mkdir(videosDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width, height },
    recordVideo: { dir: testInfo.outputPath(`golden-path-${viewportName}`), size: { width, height } },
  });
  const page = await context.newPage();
  await enterPaste(page);
  await waitForMotion(page, 2_000);
  await page.getByRole('button', { name: 'Review my request' }).click();
  await waitForMotion(page, 2_000);
  await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  const stage = await ensureStageOpen(page);
  await waitForMotion(page, 2_000);

  const skipIntro = page.getByRole('button', { name: 'Skip intro' });
  if (await skipIntro.isVisible()) await skipIntro.click();
  await waitForMotion(page, 4_000);

  const optionCards = page.locator('.decide-question-panel button[aria-pressed]');
  await optionCards.nth(0).click();
  await waitForMotion(page, 2_000);
  await optionCards.nth(1).click();
  await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  await waitForMotion(page, 4_000);

  await optionCards.nth(0).click();
  const choose = page.getByRole('button', { name: 'Choose this' }).first();
  await expect(choose).toBeVisible();
  await choose.click();
  await waitForMotion(page, 4_000);

  await page.getByRole('button', { name: /Jump to question \d+, Who provides the text/ }).click();
  await waitForMotion(page, 4_000);
  await page.getByRole('tab', { name: 'Site so far' }).click();
  await waitForMotion(page, 3_000);
  await page.getByRole('tab', { name: 'Preview' }).click();
  await waitForMotion(page, 3_000);

  if (width >= 1100) {
    const separator = page.getByRole('separator', { name: 'Resize preview stage' });
    const box = await separator.boundingBox();
    await page.mouse.move(box!.x + 5, box!.y + 60);
    await page.mouse.down();
    await page.mouse.move(box!.x - 90, box!.y + 60, { steps: 8 });
    await page.mouse.up();
    await waitForMotion(page, 3_000);
    const wider = await separator.boundingBox();
    await page.mouse.move(wider!.x + 5, wider!.y + 60);
    await page.mouse.down();
    await page.mouse.move(wider!.x + 90, wider!.y + 60, { steps: 8 });
    await page.mouse.up();
    await waitForMotion(page, 3_000);
  }

  await page.getByRole('button', { name: 'Close preview stage' }).click();
  await waitForMotion(page, 3_000);
  await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  await waitForMotion(page, 4_000);
  await page.getByRole('button', { name: 'Close preview stage' }).click();
  await waitForMotion(page, 2_000);
  await page.getByRole('button', { name: 'View brief' }).click();
  await waitForMotion(page, 4_000);
  await page.waitForTimeout(20_000);

  const video = page.video();
  await context.close();
  expect(video).not.toBeNull();
  await video!.saveAs(path.join(videosDir, `golden-path-${viewportName}.webm`));
}

test('records the 853x450 golden-path screencast', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'viewport-853x450', 'Recording is generated by the 853x450 viewport project.');
  test.setTimeout(150_000);
  await recordGoldenPath(browser, testInfo, 853, 450);
});

test('records the 1440x900 golden-path screencast', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'viewport-1440x900', 'Recording is generated by the 1440x900 viewport project.');
  test.setTimeout(150_000);
  await recordGoldenPath(browser, testInfo, 1440, 900);
});
