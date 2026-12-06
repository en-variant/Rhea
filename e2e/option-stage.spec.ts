import { expect, test, type Page } from '@playwright/test';
import { compressToEncodedURIComponent } from 'lz-string';

async function enterDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: /Freelancer Demo/i }).click({ force: true });
  await expect(page.getByLabel('Client project request')).toBeVisible();
}

async function enterDecision(page: Page, request = 'Build a website.') {
  await enterDemo(page);
  await page.getByLabel('Client project request').fill(request);
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.getByRole('region', { name: 'Option stage' })).toBeVisible();
}

async function openTopic(page: Page, blockName: RegExp, topicName: RegExp) {
  const listToggle = page.getByRole('button', { name: 'List view' });
  if (await listToggle.isVisible()) await listToggle.click();
  await page.getByRole('region', { name: 'Your site so far' }).getByRole('button', { name: blockName }).click();
  await expect(page.getByRole('heading', { name: topicName })).toBeVisible();
  const skip = page.getByRole('button', { name: 'Skip intro' });
  if (await skip.isVisible()) await skip.click();
}

async function chooseOption(page: Page, optionName: RegExp) {
  await page.getByRole('button', { name: optionName }).click();
  await page.getByRole('button', { name: 'Choose this' }).click();
}

test('golden path confirms navigation and contact form summaries', async ({ page }) => {
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  await chooseOption(page, /Simple navigation/);
  await openTopic(page, /Contact form/, /Option stage: Contact form/);
  await chooseOption(page, /Basic contact form/);
  await page.getByRole('button', { name: 'View brief' }).click();
  await expect(page.locator('#brief-menu')).toHaveValue('A simple menu with 5 links.');
  await expect(page.locator('#brief-contact_form')).toHaveValue('A basic contact form with 3 fields.');
  await expect(page.getByText('Draft estimate').first()).toBeVisible();
});

test('compares two navigation options and shows money only after a freelancer rate is entered', async ({ page }) => {
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  await page.getByRole('button', { name: /Simple navigation/ }).click();
  await page.getByRole('button', { name: /Navigation with a dropdown/ }).click();
  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  await expect(page.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Option B comparison' })).toBeVisible();
  await expect(page.getByText(/Option B takes about/)).toBeVisible();
  await expect(page.getByText(/Estimate:/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Freelancer rate (demo)' }).click();
  await page.getByLabel('Currency').selectOption('USD');
  await page.getByLabel('Hourly rate').fill('50');
  await page.getByRole('button', { name: 'Save rate' }).click();
  await expect(page.getByText(/Estimate:/).first()).toBeVisible();
  await expect(page.getByText(/Not a quote/).first()).toBeVisible();
});

test('the keyboard can open a topic, preview, pin and choose without mouse interaction', async ({ page }) => {
  await page.goto('/');
  const demo = page.getByRole('button', { name: /Freelancer Demo/i });
  await demo.focus();
  await page.keyboard.press('Enter');
  const request = page.getByLabel('Client project request');
  await request.fill('Build a website.');
  const review = page.getByRole('button', { name: 'Review my request' });
  await review.focus();
  await page.keyboard.press('Enter');
  const ask = page.getByRole('button', { name: /Ask me the right questions/ });
  await ask.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Option stage' })).toBeVisible();
  const listToggle = page.getByRole('button', { name: 'List view' });
  await listToggle.focus();
  await page.keyboard.press('Enter');
  const menu = page.getByRole('button', { name: /Header and menu/ });
  await menu.focus();
  await page.keyboard.press('Enter');
  const skip = page.getByRole('button', { name: 'Skip intro' });
  if (await skip.isVisible()) {
    await skip.focus();
    await page.keyboard.press('Enter');
  }
  const option = page.getByRole('button', { name: /Simple navigation/ });
  await option.focus();
  await page.keyboard.press('Enter');
  const choose = page.getByRole('button', { name: 'Choose this' });
  await choose.focus();
  await page.keyboard.press('Enter');
  const viewBrief = page.getByRole('button', { name: 'View brief' });
  await viewBrief.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#brief-menu')).toHaveValue('A simple menu with 5 links.');
});

test('390px bottom sheet fits the viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enterDecision(page);
  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toBeVisible();
  const box = await stage.boundingBox();
  expect(box?.height).toBeLessThanOrEqual(844 * 0.86);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('reduced motion skips the animated zoom but leaves the explainer available', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  await expect(page.getByText(/set of links that helps visitors/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
});

test('status words remain available when colour is disabled', async ({ page }) => {
  await enterDecision(page);
  const toggle = page.getByRole('button', { name: 'Check without colour' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('To be confirmed').first()).toBeVisible();
});

test('resizing during the zoom preserves the stage and its explainer', async ({ page }) => {
  await enterDecision(page);
  await page.getByRole('button', { name: 'Close option stage' }).click();
  const stage = page.getByRole('region', { name: 'Option stage' });
  await page.getByRole('button', { name: /Jump to question 2: Navigation menu/ }).click();
  await expect(stage).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(stage).toBeVisible();
  await expect(page.getByText(/set of links that helps visitors/)).toBeVisible();
});

test('opens a legacy v1 share link', async ({ page }) => {
  const legacy = { v: 1, projectType: 'website', text: 'Build a website.', answers: [], briefEdits: {}, changeRequests: [] };
  const encoded = compressToEncodedURIComponent(JSON.stringify(legacy));
  await page.goto(`/b#d=${encoded}`);
  await expect(page.getByRole('heading', { name: 'Read-only project record' })).toBeVisible();
  await expect(page.getByText('To be confirmed').first()).toBeVisible();
});

test('opens the stage under 200ms before the intro zoom finishes', async ({ page }) => {
  await enterDecision(page);
  await page.getByRole('button', { name: 'Close option stage' }).click();
  const started = Date.now();
  await page.getByRole('button', { name: /Jump to question 2: Navigation menu/ }).click();
  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toBeVisible();
  expect(Date.now() - started).toBeLessThan(200);
});

test('mobile navigation and dropdown examples stay interactive inside the stage', async ({ page }) => {
  await enterDecision(page);
  await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  await page.getByRole('button', { name: /Simple navigation/ }).click();
  await page.getByRole('button', { name: /Navigation with a dropdown/ }).click();
  const dropdownExample = page.getByRole('region', { name: 'Option B comparison' });
  await dropdownExample.getByRole('button', { name: 'Mobile' }).click();
  await dropdownExample.getByRole('button', { name: 'Open navigation links' }).click();
  const services = dropdownExample.getByRole('button', { name: /Services/ });
  await services.click();
  await expect(services).toHaveAttribute('aria-expanded', 'true');
  await expect(dropdownExample.getByRole('link', { name: 'Example subpage 1' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dropdownExample.getByRole('button', { name: 'Open navigation links' })).toHaveCount(0);
});
