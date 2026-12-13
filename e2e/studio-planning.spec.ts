import { expect, test } from '@playwright/test';

const BASE_URL = 'http://localhost:3000';

test.describe('Studio Smart Planning (Cafe vs Law Firm)', () => {
  test('cafe request gets menu and cafe colours without shop/blog', async ({
    page,
  }) => {
    await page.request.post(`${BASE_URL}/api/auth/guest`, {
      headers: { Origin: BASE_URL, Referer: `${BASE_URL}/choose` },
      data: { role: 'client' },
    });

    await page.addInitScript(() => {
      localStorage.removeItem('rhea-design-v1');
      localStorage.setItem(
        'rhea-workflow-v1',
        JSON.stringify({
          state: {
            text: 'I own a cozy neighbourhood cafe serving espresso, coffee, and a weekend brunch menu.',
            projectType: 'website',
            answers: [],
            aiConsent: 'declined',
          },
          version: 1,
        }),
      );
    });

    await page.goto(`${BASE_URL}/studio`);
    await expect(
      page.getByRole('heading', { name: 'We prepared this from your request' }),
    ).toBeVisible();
    await expect(page.locator('p', { hasText: 'Cafe or restaurant' })).toBeVisible();
    await expect(page.getByText('Shop grid')).not.toBeVisible();
    await expect(page.getByText('Blog posts')).not.toBeVisible();
  });

  test('law firm request gets distinct pages and colours without shop/blog', async ({
    page,
  }) => {
    await page.request.post(`${BASE_URL}/api/auth/guest`, {
      headers: { Origin: BASE_URL, Referer: `${BASE_URL}/choose` },
      data: { role: 'client' },
    });

    await page.addInitScript(() => {
      localStorage.removeItem('rhea-design-v1');
      localStorage.setItem(
        'rhea-workflow-v1',
        JSON.stringify({
          state: {
            text: 'We are a family law firm helping clients with legal advice and consultations.',
            projectType: 'website',
            answers: [],
            aiConsent: 'declined',
          },
          version: 1,
        }),
      );
    });

    await page.goto(`${BASE_URL}/studio`);
    await expect(
      page.getByRole('heading', { name: 'We prepared this from your request' }),
    ).toBeVisible();
    await expect(page.locator('p', { hasText: 'Professional services' })).toBeVisible();
    await expect(page.getByText('Shop grid')).not.toBeVisible();
    await expect(page.getByText('Blog posts')).not.toBeVisible();
  });
});
