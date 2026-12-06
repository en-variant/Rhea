# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: option-stage.spec.ts >> reduced motion skips the animated zoom but leaves the explainer available
- Location: e2e/option-stage.spec.ts:110:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('region', { name: 'Your site so far' }).getByRole('button', { name: /Header and menu/ })

```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { compressToEncodedURIComponent } from 'lz-string';
  3   | 
  4   | async function enterDemo(page: Page) {
  5   |   await page.goto('/');
  6   |   await page.getByRole('button', { name: /Freelancer Demo/i }).click({ force: true });
  7   |   await expect(page.getByLabel('Client project request')).toBeVisible();
  8   | }
  9   | 
  10  | async function enterDecision(page: Page, request = 'Build a website.') {
  11  |   await enterDemo(page);
  12  |   await page.getByLabel('Client project request').fill(request);
  13  |   await page.getByRole('button', { name: 'Review my request' }).click();
  14  |   await page.getByRole('button', { name: /Ask me the right questions/ }).click();
  15  |   await expect(page.getByRole('region', { name: 'Option stage' })).toBeVisible();
  16  | }
  17  | 
  18  | async function openTopic(page: Page, blockName: RegExp, topicName: RegExp) {
  19  |   const listToggle = page.getByRole('button', { name: 'List view' });
  20  |   if (await listToggle.isVisible()) await listToggle.click();
> 21  |   await page.getByRole('region', { name: 'Your site so far' }).getByRole('button', { name: blockName }).click();
      |                                                                                                         ^ Error: locator.click: Test timeout of 30000ms exceeded.
  22  |   await expect(page.getByRole('heading', { name: topicName })).toBeVisible();
  23  |   const skip = page.getByRole('button', { name: 'Skip intro' });
  24  |   if (await skip.isVisible()) await skip.click();
  25  | }
  26  | 
  27  | async function chooseOption(page: Page, optionName: RegExp) {
  28  |   await page.getByRole('button', { name: optionName }).click();
  29  |   await page.getByRole('button', { name: 'Choose this' }).click();
  30  | }
  31  | 
  32  | test('golden path confirms navigation and contact form summaries', async ({ page }) => {
  33  |   await enterDecision(page);
  34  |   await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  35  |   await chooseOption(page, /Simple navigation/);
  36  |   await openTopic(page, /Contact form/, /Option stage: Contact form/);
  37  |   await chooseOption(page, /Basic contact form/);
  38  |   await page.getByRole('button', { name: 'View brief' }).click();
  39  |   await expect(page.locator('#brief-menu')).toHaveValue('A simple menu with 5 links.');
  40  |   await expect(page.locator('#brief-contact_form')).toHaveValue('A basic contact form with 3 fields.');
  41  |   await expect(page.getByText('Draft estimate').first()).toBeVisible();
  42  | });
  43  | 
  44  | test('compares two navigation options and shows money only after a freelancer rate is entered', async ({ page }) => {
  45  |   await enterDecision(page);
  46  |   await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  47  |   await page.getByRole('button', { name: /Simple navigation/ }).click();
  48  |   await page.getByRole('button', { name: /Navigation with a dropdown/ }).click();
  49  |   const stage = page.getByRole('region', { name: 'Option stage' });
  50  |   await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  51  |   await expect(page.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  52  |   await expect(page.getByRole('region', { name: 'Option B comparison' })).toBeVisible();
  53  |   await expect(page.getByText(/Option B takes about/)).toBeVisible();
  54  |   await expect(page.getByText(/Estimate:/)).toHaveCount(0);
  55  |   await page.getByRole('button', { name: 'Freelancer rate (demo)' }).click();
  56  |   await page.getByLabel('Currency').selectOption('USD');
  57  |   await page.getByLabel('Hourly rate').fill('50');
  58  |   await page.getByRole('button', { name: 'Save rate' }).click();
  59  |   await expect(page.getByText(/Estimate:/).first()).toBeVisible();
  60  |   await expect(page.getByText(/Not a quote/).first()).toBeVisible();
  61  | });
  62  | 
  63  | test('the keyboard can open a topic, preview, pin and choose without mouse interaction', async ({ page }) => {
  64  |   await page.goto('/');
  65  |   const demo = page.getByRole('button', { name: /Freelancer Demo/i });
  66  |   await demo.focus();
  67  |   await page.keyboard.press('Enter');
  68  |   const request = page.getByLabel('Client project request');
  69  |   await request.fill('Build a website.');
  70  |   const review = page.getByRole('button', { name: 'Review my request' });
  71  |   await review.focus();
  72  |   await page.keyboard.press('Enter');
  73  |   const ask = page.getByRole('button', { name: /Ask me the right questions/ });
  74  |   await ask.focus();
  75  |   await page.keyboard.press('Enter');
  76  |   await expect(page.getByRole('region', { name: 'Option stage' })).toBeVisible();
  77  |   const listToggle = page.getByRole('button', { name: 'List view' });
  78  |   await listToggle.focus();
  79  |   await page.keyboard.press('Enter');
  80  |   const menu = page.getByRole('button', { name: /Header and menu/ });
  81  |   await menu.focus();
  82  |   await page.keyboard.press('Enter');
  83  |   const skip = page.getByRole('button', { name: 'Skip intro' });
  84  |   if (await skip.isVisible()) {
  85  |     await skip.focus();
  86  |     await page.keyboard.press('Enter');
  87  |   }
  88  |   const option = page.getByRole('button', { name: /Simple navigation/ });
  89  |   await option.focus();
  90  |   await page.keyboard.press('Enter');
  91  |   const choose = page.getByRole('button', { name: 'Choose this' });
  92  |   await choose.focus();
  93  |   await page.keyboard.press('Enter');
  94  |   const viewBrief = page.getByRole('button', { name: 'View brief' });
  95  |   await viewBrief.focus();
  96  |   await page.keyboard.press('Enter');
  97  |   await expect(page.locator('#brief-menu')).toHaveValue('A simple menu with 5 links.');
  98  | });
  99  | 
  100 | test('390px bottom sheet fits the viewport without horizontal overflow', async ({ page }) => {
  101 |   await page.setViewportSize({ width: 390, height: 844 });
  102 |   await enterDecision(page);
  103 |   const stage = page.getByRole('region', { name: 'Option stage' });
  104 |   await expect(stage).toBeVisible();
  105 |   const box = await stage.boundingBox();
  106 |   expect(box?.height).toBeLessThanOrEqual(844 * 0.86);
  107 |   expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  108 | });
  109 | 
  110 | test('reduced motion skips the animated zoom but leaves the explainer available', async ({ page }) => {
  111 |   await page.emulateMedia({ reducedMotion: 'reduce' });
  112 |   await enterDecision(page);
  113 |   await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  114 |   await expect(page.getByText(/set of links that helps visitors/)).toBeVisible();
  115 |   await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  116 | });
  117 | 
  118 | test('status words remain available when colour is disabled', async ({ page }) => {
  119 |   await enterDecision(page);
  120 |   const toggle = page.getByRole('button', { name: 'Check without colour' });
  121 |   await toggle.click();
```