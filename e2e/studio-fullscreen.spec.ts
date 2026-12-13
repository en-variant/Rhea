import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Studio Full Screen Mode (Spec 5 C)', () => {
  test('enter/exit keeps doc, selection, render counts; Esc closes card -> drawer -> fullscreen; axe clean', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.request.post(`${BASE_URL}/api/auth/guest`, {
      headers: { Origin: BASE_URL, Referer: `${BASE_URL}/choose` },
      data: { role: 'client' },
    });

    await page.addInitScript(() => {
      localStorage.removeItem('rhea-design-v1');
      localStorage.setItem('rhea-studio-level-v1', 'expert');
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
    await page.getByRole('button', { name: 'Pages', exact: false }).first().click();
    await expect(page.locator('[data-fullscreen-toggle="true"]')).toBeVisible();

    // Select hero block and record render count
    const heroBlock = page.locator('[data-block-type="hero"]').first();
    await heroBlock.click();
    const initialRenderCount = await heroBlock.getAttribute('data-render-count');

    // Enter full screen
    await page.locator('[data-fullscreen-toggle="true"]').click();
    await expect(page.locator('[data-tour="studio-overview"]')).toHaveAttribute(
      'data-fullscreen',
      'true',
    );
    expect(await heroBlock.getAttribute('data-render-count')).toBe(initialRenderCount);

    // Open Sections drawer first, then click hero block so both are open
    await page.getByRole('button', { name: 'Sections' }).click();
    await expect(page.getByRole('complementary', { name: 'Sections drawer' })).toBeVisible();
    await heroBlock.click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const serious = axe.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(serious).toEqual([]);

    // Esc 1: closes Section card
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: 'Sections drawer' })).toBeVisible();

    // Esc 2: closes Sections drawer
    await page.keyboard.press('Escape');
    await expect(page.getByRole('complementary', { name: 'Sections drawer' })).toHaveCount(0);
    await expect(page.locator('[data-tour="studio-overview"]')).toHaveAttribute(
      'data-fullscreen',
      'true',
    );

    // Esc 3: exits full screen
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-tour="studio-overview"]')).toHaveAttribute(
      'data-fullscreen',
      'false',
    );
    expect(await heroBlock.getAttribute('data-render-count')).toBe(initialRenderCount);
  });

  test('phone 390x844 starts in full screen with no horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.request.post(`${BASE_URL}/api/auth/guest`, {
      headers: { Origin: BASE_URL, Referer: `${BASE_URL}/choose` },
      data: { role: 'client' },
    });

    await page.addInitScript(() => {
      localStorage.removeItem('rhea-design-v1');
      localStorage.setItem('rhea-studio-level-v1', 'expert');
      localStorage.setItem(
        'rhea-workflow-v1',
        JSON.stringify({
          state: {
            text: 'Local bakery cafe',
            projectType: 'website',
            answers: [],
            aiConsent: 'declined',
          },
          version: 1,
        }),
      );
    });

    await page.goto(`${BASE_URL}/studio`);
    await page.getByRole('button', { name: 'Pages', exact: false }).first().click();
    await expect(page.locator('[data-tour="studio-overview"]')).toHaveAttribute(
      'data-fullscreen',
      'true',
    );
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
