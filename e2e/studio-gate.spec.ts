import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Studio Design Gate (Spec 4 A)', () => {
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 853, height: 450 },
    { width: 390, height: 844 },
  ]) {
    test(`gate is accessible and has no horizontal scroll at ${vp.width}x${vp.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(vp);
      await page.goto(`${BASE_URL}/studio/gate`);

      await expect(
        page.getByRole('heading', {
          name: /Questions done\. Want to sketch how your site could look\?/i,
        }),
      ).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);

      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      const serious = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious).toEqual([]);
    });
  }
});
