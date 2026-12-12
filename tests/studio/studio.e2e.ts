import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'medium', width: 853, height: 450 },
  { name: 'mobile', width: 390, height: 844 },
] as const;

test.describe('Studio screen', () => {
  test('switches device widths, selects block, toggles preview, and checks viewports', async ({
    page,
  }) => {
    await page.goto('/studio');
    await expect(page.getByTestId('canvas-root')).toBeVisible();

    // Switch Desktop -> Tablet -> Mobile and verify container width changes
    await page.getByRole('button', { name: /Tablet/i }).click();
    await expect(page.getByTestId('device-frame-inner')).toHaveAttribute(
      'data-device-width',
      '768',
    );

    await page.getByRole('button', { name: /Mobile/i }).click();
    await expect(page.getByTestId('device-frame-inner')).toHaveAttribute(
      'data-device-width',
      '390',
    );

    await page.getByRole('button', { name: /Desktop/i }).click();
    await expect(page.getByTestId('device-frame-inner')).toHaveAttribute(
      'data-device-width',
      '1100',
    );

    // Select hero block in Edit mode
    const hero = page.locator('[data-block-type="hero"]').first();
    await hero.click();
    await expect(hero).toHaveAttribute('data-selected', 'true');

    // Drag Newsletter from shelf into a drop gap
    const newsletterRow = page.locator('[data-shelf-row="newsletter"]');
    const heroBlock = page.locator('[data-block-type="hero"]').first();
    const heroId = await heroBlock.getAttribute('data-block-id');
    await newsletterRow.dragTo(page.locator(`[data-drop-gap="${heroId}"]`));
    await expect(page.locator('[data-block-type="newsletter"]')).toHaveCount(1);

    // Drag Contact form onto its compatible socket
    const contactRow = page.locator('[data-shelf-row="contactForm"]');
    const contactSocket = page
      .locator('[data-socket-id]')
      .filter({ hasText: 'Contact form' })
      .first();
    await contactRow.dragTo(contactSocket);
    await expect(page.locator('[data-block-type="contactForm"]')).toHaveCount(1);

    // Add CTA banner with the Add button as a complete alternative
    await page.getByRole('button', { name: 'Add CTA banner' }).click();
    await expect(page.locator('[data-block-type="ctaBanner"]')).toHaveCount(1);

    // Switch to Preview
    await page.getByRole('button', { name: /Preview/i }).click();
    await expect(page.getByTestId('canvas-root')).toHaveAttribute(
      'data-edit',
      'false',
    );

    // Check viewports for no horizontal scroll
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
      await page.screenshot({
        path: `test-results/studio-${vp.name}.png`,
      });
    }
  });
});
