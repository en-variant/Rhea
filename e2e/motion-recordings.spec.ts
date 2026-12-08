import { expect, test } from '@playwright/test';
import { enterWorkspace } from './helpers';

test.use({ video: 'on' });


for (const viewport of [{ width: 1440, height: 900 }, { width: 853, height: 450 }]) {
  test(`records Review and Decide at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await enterWorkspace(page);
      await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: /Ask me the right questions/ }).click();
      await expect(page.locator('.decide-question-panel h2')).toBeVisible();
      const skip = page.getByRole('button', { name: 'Skip intro' });
      if (await skip.isVisible().catch(() => false)) await skip.click({ force: true });
      const camera = page.locator('[data-camera-phase="live"]');
      if (await page.locator('[data-camera-phase]').count()) await expect(camera.first()).toBeVisible({ timeout: 8_000 });
      await page.waitForTimeout(700);
  });
}
