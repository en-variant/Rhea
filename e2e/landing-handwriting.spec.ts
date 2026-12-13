import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Landing Page & Handwriting Accents (Spec 5 D)', () => {
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 853, height: 450 },
    { width: 390, height: 844 },
  ]) {
    test(`renders cleanly with no horizontal overflow and passes axe at ${vp.width}x${vp.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(vp);
      await page.goto(`${BASE_URL}/`);

      await expect(
        page.getByRole('button', { name: 'Start the 3-minute tour' }),
      ).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);

      // Verify handwritten accents are >= 20px
      const smallHandElements = await page.evaluate(() => {
        const els = Array.from(
          document.querySelectorAll<HTMLElement>('.font-hand, .font-note'),
        );
        return els
          .map((el) => ({
            text: el.textContent?.trim() ?? '',
            size: parseFloat(getComputedStyle(el).fontSize),
          }))
          .filter((item) => item.size < 20);
      });
      expect(smallHandElements).toEqual([]);

      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      const serious = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious).toEqual([]);
    });
  }

  test('works with font requests blocked and reduced motion shows drawn underline', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url.includes('fonts.gstatic.com') || url.endsWith('.woff2')) {
        return route.abort();
      }
      return route.continue();
    });

    await page.goto(`${BASE_URL}/`);
    await expect(
      page.getByRole('button', { name: 'Start the 3-minute tour' }),
    ).toBeVisible();

    const offset = await page.evaluate(() => {
      const path = document.querySelector<SVGPathElement>('svg path[stroke="#B8432F"]');
      return path ? getComputedStyle(path).strokeDashoffset : null;
    });
    expect(offset === '0px' || offset === '0').toBe(true);
  });
});
