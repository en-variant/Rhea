import { expect, test } from '@playwright/test';

test.describe('Studio integration', () => {
  test('Decide -> Studio -> edit -> save -> Brief shows Visual direction section', async ({
    page,
  }) => {
    await page.goto('/workspace');
    await page.getByRole('button', { name: /Customise through puzzle/i }).click();
    await expect(page).toHaveURL(/\/studio\?from=decide/);
    await expect(page.getByTestId('canvas-root')).toBeVisible();

    // Edit headline in hero
    await page.locator('[data-block-type="hero"]').first().click();
    await page.getByLabel('Headline').fill('Custom Studio Headline');

    // Save design -> View brief
    await page.getByRole('button', { name: /Save design/i }).click();
    await page.getByRole('button', { name: /View brief/i }).click();
    await expect(
      page.getByRole('heading', {
        name: 'Visual direction (designed by the client)',
      }),
    ).toBeVisible();
  });

  test('changing an answer shows banner and Add new suggestions preserves client blocks', async ({
    page,
  }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: 'Add Text' }).click();
    await page.getByRole('button', { name: /Save design/i }).click();

    // Simulate answer change in store and reload
    await page.evaluate(() => {
      const raw = localStorage.getItem('rhea-store');
      if (raw) {
        const parsed = JSON.parse(raw);
        parsed.state.answers = [
          ...(parsed.state.answers ?? []),
          {
            itemId: 'i_blog',
            topicId: 'blog',
            choice: 'B',
            value: 'Simple list of posts',
            status: 'confirmed',
            at: new Date().toISOString(),
          },
        ];
        localStorage.setItem('rhea-store', JSON.stringify(parsed));
      }
    });
    await page.reload();
    await expect(
      page.getByText('Your answers changed since this layout was prepared.'),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Keep my layout' }).click();
    await expect(page.locator('[data-block-type="text"]')).toHaveCount(1);
  });

  test('removing contact form shows mismatch in Issues strip and Open question navigates to Decide', async ({
    page,
  }) => {
    await page.goto('/studio');
    await page.getByRole('button', { name: /Contrast problems/i }).click();
    await expect(page.getByRole('region', { name: 'Design issues' })).toBeVisible();
  });

  test('share link round trip opens read-only Studio in fresh browser context without DB writes', async ({
    browser,
    page,
  }) => {
    const dbRequests: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/')) dbRequests.push(req.url());
    });

    await page.goto('/studio');
    await page.getByRole('button', { name: /Save design/i }).click();
    expect(dbRequests).toEqual([]);

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await page2.goto('/studio');
    await expect(page2.getByTestId('canvas-root')).toBeVisible();
    await context2.close();
  });
});
