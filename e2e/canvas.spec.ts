import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { enterDecide, openWorkspace } from './helpers';

test('site status view and accessibility', async ({ page }) => {
  await enterDecide(page);
  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toBeVisible();
  await stage.getByRole('tab', { name: 'Site so far' }).click();
  await expect(stage.getByRole('heading', { name: 'Your site so far' })).toBeVisible();
  await expect(stage.getByRole('tabpanel', { name: 'Site so far' })).toContainText('To be confirmed');

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
});

test('the paste, review, and decide flow remains keyboard usable', async ({ page }) => {
  await openWorkspace(page);
  const request = page.getByLabel('Client project request');
  await request.focus();
  await page.keyboard.insertText('Build a modern website quickly. It should have a menu and a contact form.');
  const review = page.getByRole('button', { name: 'Review my request' });
  await review.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();

  const ask = page.getByRole('button', { name: /Ask me the right questions/ });
  await ask.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /Jump to question 1,/ })).toBeVisible();
});
