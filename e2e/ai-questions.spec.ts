import { expect, test, type Browser, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

mkdirSync(resolve(process.cwd(), 'artifacts'), { recursive: true });

const requestText = 'My bakery makes celebration cakes and fresh bread. Customers need to order cakes online.';
const aiFixture = {
  status: 'ready',
  questions: [{
    itemId: 'ai-order-method', topicId: 'ai-order-method', topic: 'Order method',
    text: 'How should customers place an order?', whyItMatters: 'This shapes the order flow.',
    origin: 'ai', basis: { quote: 'order cakes online' },
    options: [
      { id: 'A', title: 'Inquiry form', time: 'Usually similar', work: 'A simple form.', cost: 'Usually similar', effort: 1, hoursVerified: false, aiDrafted: true, preview: { component: 'form', props: { variant: 'inquiry' } }, reference: { component: 'form', props: { variant: 'inquiry' } } },
      { id: 'B', title: 'Online checkout', time: 'Usually longer', work: 'A checkout flow.', cost: 'Usually longer', effort: 2, hoursVerified: false, aiDrafted: true, preview: { component: 'shop', props: { variant: 'checkout' } }, reference: { component: 'shop', props: { variant: 'checkout' } } },
    ],
  }, {
    itemId: 'ai-pickup-window', topicId: 'ai-pickup-window', topic: 'Pickup timing',
    text: 'How should pickup timing be arranged?', whyItMatters: 'This sets expectations for orders.',
    origin: 'ai', basis: { quote: 'fresh bread' },
    options: [
      { id: 'A', title: 'Choose a time', time: 'Usually similar', work: 'Customers choose a slot.', cost: 'Usually similar', effort: 1, hoursVerified: false, aiDrafted: true, preview: { component: 'form', props: { variant: 'booking' } }, reference: { component: 'form', props: { variant: 'booking' } } },
      { id: 'B', title: 'Pickup window', time: 'Usually similar', work: 'Customers choose a window.', cost: 'Usually similar', effort: 1, hoursVerified: false, aiDrafted: true, preview: { component: 'form', props: { variant: 'basic' } }, reference: { component: 'form', props: { variant: 'basic' } } },
    ],
  }, {
    itemId: 'ai-product-details', topicId: 'ai-product-details', topic: 'Cake details',
    text: 'What details should customers provide for a cake order?', whyItMatters: 'This helps shape the order form.',
    origin: 'ai', basis: { quote: 'celebration cakes' },
    options: [
      { id: 'A', title: 'Basic details', time: 'Usually shorter', work: 'Name and notes.', cost: 'Usually similar', effort: 1, hoursVerified: false, aiDrafted: true, preview: { component: 'form', props: { variant: 'basic' } }, reference: { component: 'form', props: { variant: 'basic' } } },
      { id: 'B', title: 'Detailed details', time: 'Usually longer', work: 'Add size and date fields.', cost: 'Usually similar', effort: 2, hoursVerified: false, aiDrafted: true, preview: { component: 'form', props: { variant: 'detailed' } }, reference: { component: 'form', props: { variant: 'detailed' } } },
    ],
  }],
};

async function enterReview(page: Page) {
  await page.goto('/choose');
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await page.getByLabel('Client project request').fill(requestText);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Review my request' }).click();
  await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
}

async function permitFixture(page: Page, status: 'ready' | 'failed' = 'ready') {
  await page.route('**/api/ai/questions', (route) => route.fulfill({
    status: status === 'ready' ? 200 : 503,
    contentType: 'application/json',
    body: JSON.stringify(status === 'ready' ? aiFixture : { status: 'failed', questions: [] }),
  }));
  await page.getByRole('button', { name: 'Yes, ask the AI' }).focus();
  await page.keyboard.press('Enter');
}

test('consent, appended AI comparison, brief snapshot, share round trip and responsive screenshots', async ({ page, browser }: { page: Page; browser: Browser }) => {
  test.setTimeout(90_000);
  await enterReview(page);
  await expect(page.getByText('Get a few extra questions about your business?', { exact: false })).toBeVisible();
  await permitFixture(page);
  await expect(page.getByText('3 extra questions ready')).toBeVisible();
  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.getByRole('button', { name: /Jump to question 1,/ })).toBeVisible();
  const aiJump = page.getByRole('button', { name: /Order method/ });
  await expect(aiJump).toBeVisible();
  const allJumps = page.getByRole('button', { name: /Jump to question/ });
  expect(await allJumps.count()).toBeGreaterThan(1);
  await aiJump.click();
  await expect(page.getByText('AI-suggested', { exact: true })).toBeVisible();
  await expect(page.getByText('Because you wrote: “order cakes online”')).toBeVisible();
  expect(await page.getByRole('button', { name: /Jump to question/ }).last().getAttribute('aria-label')).toContain('Cake details');

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.filter((violation) => ['serious', 'critical'].includes(violation.impact ?? ''))).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: resolve(process.cwd(), 'artifacts/ai-question-1440x900.png'), fullPage: true });
  for (const viewport of [{ width: 853, height: 450 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.screenshot({ path: resolve(process.cwd(), `artifacts/ai-question-${viewport.width}x${viewport.height}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 900 });

  const stage = page.getByRole('region', { name: 'Option stage' });
  await expect(stage).toBeVisible();
  await stage.getByRole('tab', { name: 'Preview', exact: true }).click();
  const skip = stage.getByRole('button', { name: 'Skip intro' });
  if (await skip.isVisible()) await skip.click();
  const compare = stage.getByRole('button', { name: 'Compare options' });
  await compare.focus();
  await page.keyboard.press('Enter');
  await expect(stage.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  await expect(stage.getByRole('region', { name: 'Option B comparison' })).toBeVisible();
  await expect(stage.getByText('No estimate yet. Ask your freelancer.').first()).toBeVisible();
  await expect(stage.getByText('AI-drafted effect').first()).toBeVisible();
  const choose = stage.getByRole('button', { name: 'Choose this' }).first();
  await choose.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'View brief' }).click();
  await expect(page.getByRole('heading', { name: 'Built strictly from confirmed facts.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'About your business' })).toBeVisible();
  await expect(page.getByText('From an AI-suggested question')).toBeVisible();
  await expect(page.getByText('Because you wrote: “order cakes online”')).toBeVisible();

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { (window as Window & { __copied?: string }).__copied = value; } } });
  });
  await page.getByRole('button', { name: 'Copy link' }).click();
  const shareUrl = await page.evaluate(() => (window as Window & { __copied?: string }).__copied ?? '');
  expect(shareUrl).toContain('/b#d=');
  const fresh = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const freshPage = await fresh.newPage();
  await freshPage.goto(shareUrl);
  await expect(freshPage.getByRole('heading', { name: 'About your business' })).toBeVisible();
  await expect(freshPage.getByText('Inquiry form', { exact: true })).toBeVisible();
  await fresh.close();
});

test('provider failure keeps the checklist decision flow available and adds no AI question', async ({ page }) => {
  await enterReview(page);
  await permitFixture(page, 'failed');
  await expect(page.getByText('AI questions could not be prepared')).toBeVisible();
  await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  await expect(page.getByRole('button', { name: /Jump to question 1,/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Jump to question.*Order method/ })).toHaveCount(0);
  await expect(page.getByText('About your business')).toHaveCount(0);
});

test('late AI results announce once and remain usable with keyboard only', async ({ page }) => {
  await enterReview(page);
  let releaseResponse!: () => void;
  const responseGate = new Promise<void>((resolve) => { releaseResponse = resolve; });
  await page.route('**/api/ai/questions', async (route) => {
    await responseGate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(aiFixture) });
  });
  await page.getByRole('button', { name: 'Yes, ask the AI' }).focus();
  await page.keyboard.press('Enter');
  const ask = page.getByRole('button', { name: /Ask me the right questions/ });
  await ask.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: /Jump to question 1,/ })).toBeVisible();
  releaseResponse();
  await expect(page.getByRole('status').filter({ hasText: 'Added 3 questions about your business' })).toBeVisible();
  const totalAfterAppend = await page.getByText(/^Question \d+ of \d+$/).textContent();
  const firstAiQuestion = page.getByRole('button', { name: /Jump to question.*Order method/ });
  await firstAiQuestion.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('AI-suggested', { exact: true })).toBeVisible();
  const stage = page.getByRole('region', { name: 'Option stage' });
  const compare = stage.getByRole('button', { name: 'Compare options' });
  await compare.focus();
  await page.keyboard.press('Enter');
  const choose = stage.getByRole('button', { name: 'Choose this' }).first();
  await choose.focus();
  await page.keyboard.press('Enter');
  expect((await page.getByText(/^Question \d+ of \d+$/).textContent())?.match(/of (\d+)/)?.[1]).toBe(totalAfterAppend?.match(/of (\d+)/)?.[1]);
});
