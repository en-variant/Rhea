import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { enterDecide, enterWorkspace } from './helpers';

async function screenshotStillState(page: Page) {
  await page.addStyleTag({ content: 'canvas, nextjs-portal { display: none !important; }' });
  await page.waitForTimeout(1_500);
  const mask = [page.locator('[data-testid="background-media"]')];
  const first = await page.screenshot({ mask, maskColor: '#fff' });
  await page.waitForTimeout(1_000);
  const second = await page.screenshot({ mask, maskColor: '#fff' });
  const digest = (image: Buffer) => createHash('sha256').update(image).digest('hex');
  expect(digest(second)).toBe(digest(first));
}

test('idle Review and Decide screens remain still outside the background', async ({ page }) => {
  await enterWorkspace(page);
  await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
  await screenshotStillState(page);

  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  const skipIntro = page.getByRole('button', { name: 'Skip intro' });
  if (await skipIntro.isVisible().catch(() => false)) await skipIntro.click({ force: true });
  await expect(page.locator('[data-camera-phase]')).toHaveAttribute('data-camera-phase', 'live', { timeout: 6_000 }).catch(() => undefined);
  await screenshotStillState(page);

  const infiniteTargets = await page.evaluate(() => document.getAnimations()
    .filter((animation) => animation.effect?.getTiming().iterations === Infinity)
    .map((animation) => {
      const target = (animation.effect as KeyframeEffect).target;
      return target instanceof Element && target.closest('[data-testid="background-media"]') !== null;
    }));
  expect(infiniteTargets.every(Boolean)).toBe(true);
});

test('reduced motion removes transform transitions in the golden workflow screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterDecide(page);
  await page.waitForTimeout(500);
  const transformTransitions = await page.evaluate(() => document.getAnimations()
    .filter((animation) => animation.playState === 'running')
    .filter((animation) => animation.effect instanceof KeyframeEffect)
    .filter((animation) => (animation.effect as KeyframeEffect).getKeyframes().some((frame) => 'transform' in frame || 'translate' in frame))
    .length);
  expect(transformTransitions).toBe(0);
});
