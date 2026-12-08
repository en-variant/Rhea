import { expect, test, type Page } from '@playwright/test';
import { compressToEncodedURIComponent } from 'lz-string';
import { openWorkspace } from './helpers';

async function expectSingleIconAndPlainLabels(page: Page) {
  const controls = page.locator('button:visible, a[role="button"]:visible, [role="button"]:visible');
  for (const control of await controls.all()) {
    expect(await control.locator('svg').count(), await control.evaluate(el => el.outerHTML)).toBeLessThanOrEqual(1);
    const label = (await control.innerText()).trim();
    expect(label).not.toMatch(/[←↑→↓➜➔↗]|->|=>|>>/);
  }
}

test('buttons use one icon and labels contain no arrow characters across workflow views', async ({ page }) => {
  await openWorkspace(page);
  await page.getByLabel('Client project request').fill('Build a modern website quickly. It should have a menu and a contact form.');
  await expectSingleIconAndPlainLabels(page);
  const pasteAction = page.getByRole('button', { name: 'Review my request' });
  await pasteAction.scrollIntoViewIfNeeded();
  const pasteBox = await pasteAction.boundingBox();
  await pasteAction.hover();
  expect(await pasteAction.boundingBox()).toEqual(pasteBox);

  await pasteAction.click();
  await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
  await expectSingleIconAndPlainLabels(page);

  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  await expectSingleIconAndPlainLabels(page);

  await page.getByRole('button', { name: /4\. Brief/ }).click();
  await expect(page.getByRole('heading', { name: /Built strictly from confirmed facts/ })).toBeVisible();
  await expectSingleIconAndPlainLabels(page);

  const encoded = compressToEncodedURIComponent(JSON.stringify({ v: 1, projectType: 'website', text: 'Build a website.', answers: [], briefEdits: {}, changeRequests: [] }));
  await page.goto(`/b#d=${encoded}`);
  await expect(page.getByRole('heading', { name: 'Read-only project record' })).toBeVisible();
  await expectSingleIconAndPlainLabels(page);
});
