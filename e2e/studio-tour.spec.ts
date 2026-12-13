import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Studio Camera & 25-Step Tour (Spec 4 G)', () => {
  for (const zoomFactor of [1, 1.2, 1.5]) {
    test(`tour targets stay inside viewport and axe is clean at ${Math.round(zoomFactor * 100)}% zoom`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: Math.round(1440 / zoomFactor),
        height: Math.round(900 / zoomFactor),
      });

      await page.request.post(`${BASE_URL}/api/auth/guest`, {
        headers: { Origin: BASE_URL, Referer: `${BASE_URL}/choose` },
        data: { role: 'client' },
      });

      await page.addInitScript(() => {
        localStorage.removeItem('rhea-design-v1');
        localStorage.removeItem('rhea-studio-tour-v1');
        localStorage.setItem('rhea-studio-level-v1', 'new');
        localStorage.setItem(
          'rhea-workflow-v1',
          JSON.stringify({
            state: {
              text: 'I own a cozy neighbourhood cafe serving espresso and pastries.',
              projectType: 'website',
              answers: [],
              aiConsent: 'declined',
            },
            version: 1,
          }),
        );
      });

      await page.goto(`${BASE_URL}/studio`);
      await expect(page.getByText('Step 1 of 25', { exact: true })).toBeVisible();

      // Step through several steps and verify dialog stays inside viewport
      for (let i = 0; i < 6; i++) {
        const dialog = page.getByRole('dialog');
        const box = await dialog.boundingBox();
        const vp = page.viewportSize()!;
        expect(box).not.toBeNull();
        if (box) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.y).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(vp.width + 2);
          expect(box.y + box.height).toBeLessThanOrEqual(vp.height + 2);
        }
        await page.getByRole('button', { name: 'Next', exact: true }).click();
      }

      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa'])
        .analyze();
      const serious = axe.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(serious).toEqual([]);

      await page.getByRole('button', { name: 'Skip tour' }).click();
      await expect(
        page.getByRole('heading', { name: 'We prepared this from your request' }),
      ).toBeVisible();
    });
  }
});
