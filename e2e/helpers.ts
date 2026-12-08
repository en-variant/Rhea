import { expect, type Page } from '@playwright/test';

const baseUrl = 'http://localhost:3000';

export async function openWorkspace(page: Page) {
  const response = await page.request.post(`${baseUrl}/api/auth/login`, {
    data: { email: 'e2e-client@example.test', password: 'e2e-client-test', name: 'E2E Client', role: 'client' },
  });
  expect(response.ok()).toBeTruthy();
  await page.goto(`${baseUrl}/workspace`);
}

export async function enterWorkspace(page: Page, request = 'Build a modern website quickly. It should have a menu and a contact form.') {
  await openWorkspace(page);
  await page.getByLabel('Client project request').fill(request);
  await page.getByRole('button', { name: 'Review my request' }).click();
}

export async function enterDecide(page: Page, request = 'Build a modern website quickly. It should have a menu and a contact form.') {
  await enterWorkspace(page, request);
  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.locator('.decide-question-panel h2')).toBeVisible();
}
