import { expect, test } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test('Studio visual fixes, colour blend on hero, click-outside dropdowns, and zoom tour', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const guestRes = await page.request.post(`${BASE_URL}/api/auth/guest`, {
    headers: {
      Origin: BASE_URL,
      Referer: `${BASE_URL}/choose`,
    },
    data: { role: 'client' },
  });
  expect(guestRes.ok()).toBeTruthy();
  await page.goto(`${BASE_URL}/workspace`);
  await page
    .getByLabel('Client project request')
    .fill('We run a cosy cafe and want a menu and opening hours, no blog.');
  await page.getByRole('button', { name: 'Review my request' }).click();

  // 1. Puzzle Board is immediately identifiable in the top stepper
  const puzzleLink = page.getByRole('link', { name: /Puzzle Board/i });
  await expect(puzzleLink).toBeVisible();
  await puzzleLink.click();

  // 2. Design Gate -> choose "I am new to this" -> Start designing
  await expect(
    page.getByRole('heading', {
      name: /Questions done\. Want to sketch how your site could look\?/i,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Start designing' }).click();

  // Wait for /studio to mount
  await expect(page.getByText('Puzzle Board').first()).toBeVisible();

  // 3. Spotlight tour launches cleanly and never overflows or places card off-screen
  const skipBtn = page.getByRole('button', { name: 'Skip tour' });
  await expect(skipBtn).toBeVisible();

  for (let i = 0; i < 6; i++) {
    const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(1442);
      expect(box.y + box.height).toBeLessThanOrEqual(902);
    }
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(overflow).toBe(false);
    if (i === 1) {
      await page.screenshot({ path: '/tmp/studio-tour-desktop.png' });
    }
    await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  }

  // Escape ends the tour
  await page.keyboard.press('Escape');
  await expect(skipBtn).not.toBeVisible();

  // Dismiss Plan step if currently on Step 0 to enter Step 1 Look
  const looksGoodBtn = page.getByRole('button', { name: 'Looks good, start' });
  if (await looksGoodBtn.isVisible()) {
    await looksGoodBtn.click();
  }
  await page.screenshot({ path: '/tmp/studio-step1-hero.png' });

  // 4. Dropdowns close when clicking outside on the page
  const helpBtn = page.getByRole('button', { name: 'Help tour' });
  await helpBtn.click();
  await expect(
    page.getByRole('menu', { name: 'Help and tutorial level' }),
  ).toBeVisible();
  await page.mouse.click(20, 300);
  await expect(
    page.getByRole('menu', { name: 'Help and tutorial level' }),
  ).not.toBeVisible();

  const moreBtn = page.getByRole('button', { name: 'More actions' });
  await moreBtn.click();
  await expect(page.getByRole('menu', { name: 'More actions' })).toBeVisible();
  await page.mouse.click(20, 300);
  await expect(
    page.getByRole('menu', { name: 'More actions' }),
  ).not.toBeVisible();

  // 5. "Add a colour blend" updates the Hero background gradient directly (not just extra buttons)
  const blendSwitch = page.getByRole('switch', { name: 'Add a colour blend' });
  await blendSwitch.scrollIntoViewIfNeeded();
  await blendSwitch.click();
  await expect(blendSwitch).toHaveAttribute('aria-checked', 'true');

  const sunsetBtn = page.getByRole('button', {
    name: /Apply Sunset colour blend/i,
  });
  await sunsetBtn.click();

  const heroBg = await page.evaluate(() => {
    const hero = document.querySelector('.studio-canvas .sc-hero');
    return hero ? getComputedStyle(hero).backgroundImage : '';
  });
  expect(heroBg).toContain('linear-gradient');

  await page.screenshot({ path: '/tmp/studio-blend-hero.png' });

  // 6. Phone viewport check: open Quick tour and verify bottom sheet fits 390x844
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Help tour' }).click();
  await page.getByRole('menuitem', { name: 'Quick tour' }).click();
  await expect(page.getByRole('button', { name: 'Skip tour' })).toBeVisible();
  const mobileOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 2,
  );
  expect(mobileOverflow).toBe(false);
  await page.screenshot({ path: '/tmp/studio-tour-mobile.png' });
});
