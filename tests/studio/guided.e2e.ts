import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'medium', width: 853, height: 450 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

test.describe('Guided Studio E2E and Complexity Limits', () => {
  test('acceptance flow, complexity limits, and responsive screenshots', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('rhea-studio-tour-v1', '1');
    });
    await page.goto('/studio?sample=typical');
    await expect(page.getByTestId('canvas-root')).toBeVisible();

    const countInteractive = async () =>
      page.evaluate(() => {
        const els = document.querySelectorAll('button, a, input, select, textarea');
        let visible = 0;
        for (const el of els) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) visible += 1;
        }
        return visible;
      });

    // Step 1 complexity <= 30
    expect(await countInteractive()).toBeLessThanOrEqual(30);

    await page.getByRole('button', { name: /Warm and friendly/i }).click();
    await page.getByRole('button', { name: /Choose Ocean colour/i }).click();
    await page
      .getByRole('button', { name: 'Next: choose pages and sections' })
      .click();

    // Step 2 complexity <= 35
    expect(await countInteractive()).toBeLessThanOrEqual(35);

    await page.locator('[data-block-type="hero"]').first().click();
    await page.getByLabel('Headline').fill('Playwright Guided Headline');
    await page.getByRole('button', { name: 'Done' }).click();

    await page.getByRole('button', { name: '+ Add a section' }).click();
    await page.getByRole('button', { name: /Text section/i }).click();
    await page.getByRole('button', { name: 'Undo' }).click();

    await page.getByRole('button', { name: 'Next: check and save' }).click();

    // Step 3 complexity <= 30
    expect(await countInteractive()).toBeLessThanOrEqual(30);

    await page.getByRole('button', { name: 'Save my design' }).first().click();
    await expect(page.getByText('Design saved to your brief.')).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
      await page.screenshot({
        path: `test-results/guided-${vp.name}.png`,
      });
    }
  });
});
