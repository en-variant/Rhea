import { expect, test } from '@playwright/test';

const SAMPLES = ['empty', 'typical', 'full'] as const;

test.describe('Studio Test Aids & Complexity Limits', () => {
  for (const sample of SAMPLES) {
    test(`acceptance flow passes for ?sample=${sample}`, async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem('rhea-studio-tour-v1', '1');
      });
      await page.goto(`/studio?sample=${sample}`);
      await expect(page.getByTestId('canvas-root')).toBeVisible();

      await page.getByRole('button', { name: /Warm and friendly/i }).click();
      await page.getByRole('button', { name: /Choose Ocean colour/i }).click();
      await page
        .getByRole('button', { name: 'Next: choose pages and sections' })
        .click();

      await page.locator('[data-block-type="hero"]').first().click();
      await page.getByLabel('Headline').fill(`Sample ${sample} headline`);
      await page.getByRole('button', { name: 'Done' }).click();

      await page.getByRole('button', { name: '+ Add a section' }).click();
      await page.getByRole('button', { name: /Text section/i }).click();
      await page.getByRole('button', { name: 'Undo' }).click();

      await page.getByRole('button', { name: 'Next: check and save' }).click();
      await page.getByRole('button', { name: 'Save my design' }).first().click();
      await expect(page.getByText('Design saved to your brief.')).toBeVisible();
    });
  }

  test('complexity limit: step 1 <= 30, step 2 <= 35, step 3 <= 30', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('rhea-studio-tour-v1', '1');
    });
    await page.goto('/studio?sample=typical');
    await expect(page.getByTestId('canvas-root')).toBeVisible();

    const countInteractive = () =>
      page.evaluate(() => {
        let count = 0;
        for (const el of document.querySelectorAll('button, a, input, select, textarea')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) count += 1;
        }
        return count;
      });

    expect(await countInteractive()).toBeLessThanOrEqual(30);

    await page
      .getByRole('button', { name: 'Next: choose pages and sections' })
      .click();
    expect(await countInteractive()).toBeLessThanOrEqual(35);

    await page.getByRole('button', { name: 'Next: check and save' }).click();
    expect(await countInteractive()).toBeLessThanOrEqual(30);
  });

  test('/studio/selftest shows every line as PASS', async ({ page }) => {
    await page.goto('/studio/selftest');
    await expect(page.getByTestId('selftest-summary')).toContainText('ALL PASS');
    const statuses = await page
      .locator('[data-selftest-status]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-selftest-status')));
    expect(statuses.length).toBeGreaterThanOrEqual(9);
    for (const s of statuses) {
      expect(s).toBe('PASS');
    }
  });
});
