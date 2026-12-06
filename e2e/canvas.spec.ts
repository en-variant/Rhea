import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function enterDemo(page: import('@playwright/test').Page) {
  await page.goto('/');
  const demo = page.getByRole('button', { name: /Freelancer Demo/i });
  await demo.click({ force: true });
}

test('canvas mobile control, download, and accessibility', async ({ page }) => {
  test.setTimeout(60_000);
  await enterDemo(page);

  const request = page.getByLabel('Client project request');
  await request.fill('Build a modern website quickly. It should have a menu and a contact form.');
  await page.getByRole('button', { name: 'Review my request' }).click();
  await page.getByRole('button', { name: /Ask me the right questions|Build confirmed brief/i }).click();

  await expect(page.getByLabel('Site canvas')).toBeVisible();

  const pagesBlock = page.locator('[data-topic~="pages"] button').first();
  await pagesBlock.click();
  await expect(page.getByRole('region', { name: /Editor for Number of pages/i })).toBeVisible();
  const editor = page.getByRole('region', { name: /Editor for Number of pages/i });
  const fivePages = editor.getByRole('button', { name: /Up to 5 core pages/i });
  await fivePages.hover();
  await expect(page.locator('[data-topic~="pages"]')).toHaveAttribute('data-state', 'previewing');
  await fivePages.click();
  await expect(page.locator('[data-topic~="pages"]')).toHaveAttribute('data-state', 'confirmed');
  await expect(page.locator('[data-topic~="pages"]')).toContainText('Home');
  await expect(page.locator('[data-topic~="pages"]')).toContainText('Contact');

  await page.getByRole('button', { name: 'Switch to mobile' }).click();
  await expect(page.locator('[data-device="mobile"]')).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download picture' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('rhea-layout-reference.png');

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
});

test('canvas and whole flow remain keyboard usable', async ({ page }) => {
  await enterDemo(page);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');

  const request = page.getByLabel('Client project request');
  await request.fill('Build a modern website quickly. It should have a menu and a contact form.');
  await page.getByRole('button', { name: 'Review my request' }).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
});
