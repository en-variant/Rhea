import { expect, test } from '@playwright/test';
import { holdToReview } from './helpers';

const BASE_URL = 'http://localhost:3000';

test('changing Main colour on Bold look recolours hero gradient end stop', async ({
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

  await page.goto(`${BASE_URL}/studio/gate`);
  await page.getByRole('radio', { name: /I know what I want/i }).click();
  await page.getByRole('button', { name: 'Start designing' }).click();

  await expect(page.getByText('Choose a look')).toBeVisible();

  // Pick Bold and expressive
  await page.getByRole('button', { name: /Bold and expressive/i }).click();
  const initialGradient = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-tour="preview"] [data-testid="canvas-root"]',
    );
    return el ? el.style.getPropertyValue('--d-gradient') : '';
  });
  expect(initialGradient).toContain('linear-gradient');

  // Change Main colour to Midnight (#4F46E5)
  await page
    .getByRole('button', { name: /Choose Midnight colour #4F46E5/i })
    .click();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const el = document.querySelector<HTMLElement>(
          '[data-tour="preview"] [data-testid="canvas-root"]',
        );
        return el ? el.style.getPropertyValue('--d-gradient') : '';
      }),
    )
    .not.toBe(initialGradient);

  const updatedGradient = await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-tour="preview"] [data-testid="canvas-root"]',
    );
    return el ? el.style.getPropertyValue('--d-gradient') : '';
  });
  expect(updatedGradient.toUpperCase()).toContain('#4F46E5');
  void holdToReview;
});
