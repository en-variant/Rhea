import { expect, test } from '@playwright/test';
import { openWorkspace } from './helpers';

test('project switch slides a single indicator without moving the controls', async ({ page }) => {
  await openWorkspace(page);
  const track = page.getByRole('group', { name: 'Project type' });
  const website = track.getByRole('button', { name: 'Website' });
  const branding = track.getByRole('button', { name: /Logo.*branding/i });
  const indicator = track.locator('[data-project-type-active-pill]');
  await expect(website).toHaveAttribute('aria-pressed', 'true');
  const before = await website.boundingBox();
  const left = (await indicator.boundingBox())!.x;
  await branding.click();
  await expect(branding).toHaveAttribute('aria-pressed', 'true');
  await expect(track).toHaveAttribute('data-project-type', 'branding');
  await expect.poll(async () => (await indicator.boundingBox())!.x).toBeGreaterThan(left + 10);
  expect(await website.boundingBox()).toEqual(before);
  await expect(page.locator('.rhea-interactive-arrow-clone, .rhea-interactive-ripple-layer')).toHaveCount(0);
  await website.click();
  await expect(website).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => Math.abs((await indicator.boundingBox())!.x - left)).toBeLessThan(1);
});
