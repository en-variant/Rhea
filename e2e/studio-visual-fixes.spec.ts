import { expect, test } from '@playwright/test';
import { holdToReview } from './helpers';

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
  await holdToReview(page);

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

  for (let i = 0; i < 7; i++) {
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
    if (i === 0) {
      await page.screenshot({ path: '/tmp/studio-tour-step1.png' });
    }
    if (i === 1) {
      await page.screenshot({ path: '/tmp/studio-tour-desktop.png' });
    }
    if (i === 6) {
      await page.screenshot({ path: '/tmp/studio-tour-look.png' });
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

  // 4. Dropdowns and drawers close when clicking outside on the page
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

  // Advanced settings closes when clicking canvas backdrop
  await page.getByRole('button', { name: 'More options' }).click();
  const advDialog = page.getByRole('dialog', { name: 'Advanced settings' });
  await expect(advDialog).toBeVisible();
  await page.mouse.click(40, 300);
  await expect(advDialog).not.toBeVisible();

  // 5. "Add a colour blend" updates the live Hero background gradient directly
  const blendSwitch = page.getByRole('switch', { name: 'Add a colour blend' });
  await blendSwitch.scrollIntoViewIfNeeded();
  await blendSwitch.click();
  await expect(blendSwitch).toHaveAttribute('aria-checked', 'true');

  const sunsetBtn = page.getByRole('button', {
    name: /Apply Sunset colour blend/i,
  });
  await sunsetBtn.click();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const hero = document.querySelector(
          '[data-tour="preview"] .studio-canvas .sc-hero',
        );
        return hero ? getComputedStyle(hero).backgroundImage : '';
      }),
    )
    .toContain('linear-gradient');

  await page.screenshot({ path: '/tmp/studio-blend-hero.png' });

  // Verify Step 2 page menu & SectionPicker backdrop close on outside click
  await page.getByRole('button', { name: '2. Pages' }).click();
  const pageMoreBtn = page.getByRole('button', { name: /More options for /i });
  await pageMoreBtn.click();
  await expect(page.getByRole('menu').last()).toBeVisible();
  await page.mouse.click(20, 300);
  await expect(page.getByRole('menu')).toHaveCount(0);

  await page.getByRole('button', { name: /Add a section/i }).first().click();
  const pickerDialog = page.getByRole('dialog', { name: 'Add a section' });
  await expect(pickerDialog).toBeVisible();
  await page.mouse.click(10, 10);
  await expect(pickerDialog).not.toBeVisible();

  // Verify Step 3 Download popover closes on outside click
  await page.getByRole('button', { name: '3. Check and save' }).click();
  await page.getByRole('button', { name: /^Download$/i }).click();
  await expect(page.getByRole('button', { name: 'design.json' })).toBeVisible();
  await page.mouse.click(20, 300);
  await expect(
    page.getByRole('button', { name: 'design.json' }),
  ).not.toBeVisible();

  // 6. Phone viewport check: open Quick tour and verify bottom sheet & topbar fit 390x844 cleanly
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Help tour' }).click();
  await page.getByRole('menuitem', { name: 'Quick tour' }).click();
  await expect(page.getByRole('button', { name: 'Skip tour' })).toBeVisible();
  const mobileOverflow = await page.evaluate(() => {
    const header = document.querySelector('header');
    const overview = document.querySelector('[data-tour="studio-overview"]');
    const headerTooWide = header ? header.scrollWidth > window.innerWidth + 2 : false;
    const overviewTooWide = overview ? overview.scrollWidth > window.innerWidth + 2 : false;
    return (
      document.documentElement.scrollWidth > window.innerWidth + 2 ||
      headerTooWide ||
      overviewTooWide
    );
  });
  expect(mobileOverflow).toBe(false);
  await page.screenshot({ path: '/tmp/studio-tour-mobile.png' });
});
