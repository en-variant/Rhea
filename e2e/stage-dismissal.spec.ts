import { expect, test, type Page } from '@playwright/test';

async function enterDemo(page: Page) {
  const response = await page.request.post('/api/auth/login', {
    data: {
      email: 'client@bakery.co',
      password: 'rhea-demo-user',
      name: 'Maya (Client)',
      role: 'client',
    },
  });
  expect(response.ok()).toBeTruthy();
  expect((await response.json()).user.role).toBe('client');
  await page.goto('/workspace');
  await expect(page.getByLabel('Client project request')).toBeVisible();
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 800, height: 800 }]) {
  test(`preview dismissal and interaction stability at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await enterDemo(page);
    await page.getByLabel('Client project request').fill('Build a website.');
    await page.getByRole('button', { name: 'Review my request' }).click();
    await page.getByRole('button', { name: /Ask me the right questions/ }).click();

    const panel = page.locator('[data-stage-open]');
    const first = page.getByRole('button', { name: /One scrolling page/ });
    const second = page.getByRole('button', { name: /Five pages/ });
    await second.hover();
    await expect(panel).toHaveAttribute('data-stage-open', 'true');
    await expect(panel.getByRole('heading', { name: 'Option B: Five pages' })).toBeVisible();
    // Moving away from the card must not replace option B with the default A.
    await page.getByRole('button', { name: 'Close preview stage' }).hover();
    await expect(panel.getByRole('heading', { name: 'Option B: Five pages' })).toBeVisible();
    await page.getByRole('button', { name: 'Close preview stage' }).click();
    await expect(panel).toHaveAttribute('data-stage-open', 'false');
    await first.hover();
    await second.hover();
    await second.focus();
    await expect(panel).toHaveAttribute('data-stage-open', 'false');

    // Explicit click is still allowed after dismissal.
    await second.click();
    await expect(panel).toHaveAttribute('data-stage-open', 'true');
    await expect(panel.getByRole('button', { name: 'Choose this' })).toBeAttached();
    await page.getByRole('button', { name: 'Close preview stage' }).click();
    await expect(panel).toHaveAttribute('data-stage-open', 'false');
    await page.getByRole('button', { name: 'Reopen preview stage' }).click();
    await expect(panel).toHaveAttribute('data-stage-open', 'true');
  });
}

test('click toggles a single preview lock; hover resumes after unlock; comparison is explicit', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await enterDemo(page);
  await page.getByLabel('Client project request').fill('Build a website.');
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: /Ask me the right questions/ }).click();

  const panel = page.locator('[data-stage-open]');
  const first = page.getByRole('button', { name: /One scrolling page/ });
  const second = page.getByRole('button', { name: /Five pages/ });
  const exampleA = panel.getByRole('heading', { name: 'Option A: One scrolling page' });
  const exampleB = panel.getByRole('heading', { name: 'Option B: Five pages' });

  await first.hover();
  await expect(exampleA).toBeVisible();
  await second.hover();
  await expect(exampleB).toBeVisible();
  await expect(exampleA).toHaveCount(0);
  await first.click();
  await expect(exampleA).toBeVisible();
  await second.hover();
  await second.focus();
  await expect(exampleA).toBeVisible();
  await expect(exampleB).toHaveCount(0);
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(second).toHaveAttribute('aria-pressed', 'false');

  await second.click();
  await expect(exampleB).toBeVisible();
  await expect(exampleA).toHaveCount(0);
  await expect(panel).toHaveAttribute('data-stage-mode', 'explaining');
  await first.hover();
  await expect(exampleB).toBeVisible();
  const skip = panel.getByRole('button', { name: 'Skip intro' });
  if (await skip.isVisible()) await skip.click();
  const pageTwo = panel.getByRole('tab', { name: 'Page 2' });
  await pageTwo.click();
  await expect(pageTwo).toHaveAttribute('aria-selected', 'true');
  await expect(panel.getByRole('button', { name: 'Choose this' })).toBeVisible();
  await second.click();
  await expect(second).toHaveAttribute('aria-pressed', 'false');
  await expect(panel).toHaveAttribute('data-stage-mode', 'previewing');
  await expect(pageTwo).toHaveAttribute('aria-selected', 'true');
  await first.hover();
  await expect(exampleA).toBeVisible();
  await expect(exampleB).toHaveCount(0);
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await second.hover();
  await expect(exampleA).toBeVisible();
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'false');
  await second.hover();
  await expect(exampleB).toBeVisible();
  await expect(exampleA).toHaveCount(0);

  await panel.getByRole('button', { name: 'Compare options' }).click();
  await expect(panel).toHaveAttribute('data-stage-mode', 'comparing');
  await expect(panel.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Option B comparison' })).toBeVisible();
  await first.click();
  await expect(exampleA).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Option B comparison' })).toHaveCount(0);
});
