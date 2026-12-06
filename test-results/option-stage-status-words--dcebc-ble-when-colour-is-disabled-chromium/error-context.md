# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: option-stage.spec.ts >> status words remain available when colour is disabled
- Location: e2e/option-stage.spec.ts:118:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: /Freelancer Demo/i })
    - locator resolved to <button type="button" class="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-left text-xs hover:border-forest hover:bg-cream/80 transition-colors cursor-pointer">…</button>
  - attempting click action
    - scrolling into view if needed
    - done scrolling

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - main [ref=e3]:
    - generic [ref=e5]:
      - generic [ref=e6]:
        - generic [ref=e7]:
          - generic [ref=e8]: Rhea Notebook
          - heading "Receipts for every requirement." [level=1] [ref=e13]:
            - generic [ref=e14]:
              - generic [ref=e15]: Receipts
              - generic [ref=e16]: for
              - generic [ref=e17]: every
              - generic [ref=e18]: requirement.
          - paragraph [ref=e19]: Local-first notebook session—your pasted requests stay in your browser.
        - generic [ref=e20]:
          - paragraph [ref=e21]: Never silently invented by a tool.
          - paragraph [ref=e22]: Rules classify every line with exact quotes; people make every decision.
      - generic [ref=e23]:
        - generic [ref=e24]:
          - generic [ref=e25]:
            - heading "Sign in to workspace" [level=2] [ref=e26]
            - paragraph [ref=e27]: Choose your perspective and jump right in.
          - tablist "Authentication mode" [ref=e28]:
            - tab "Sign in" [selected] [ref=e29]
            - tab "Register" [ref=e30]
        - generic [ref=e31]:
          - generic [ref=e32]:
            - generic [ref=e33]: Email address
            - textbox "Email address" [ref=e38]:
              - /placeholder: you@studio.com
          - generic [ref=e39]:
            - generic [ref=e40]: Password (min 6 chars)
            - textbox "Password (min 6 chars)" [ref=e45]:
              - /placeholder: ••••••
          - generic [ref=e46]:
            - generic [ref=e47]: Signed in as
            - generic [ref=e48]:
              - button "Freelancer / Team" [ref=e49]
              - button "Client" [ref=e54]
          - button "Sign in" [ref=e60] [cursor=pointer]
        - generic [ref=e64]:
          - paragraph [ref=e65]:
            - generic [ref=e69]: Quick demo access
          - generic [ref=e70]:
            - button "Freelancer Demo chandan@rhea.app" [ref=e71] [cursor=pointer]:
              - generic [ref=e72]: Freelancer Demo
              - text: chandan@rhea.app
            - button "Client Demo client@bakery.co" [ref=e73] [cursor=pointer]:
              - generic [ref=e74]: Client Demo
              - text: client@bakery.co
  - generic [ref=e77]:
    - generic [ref=e78]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - button "Open Next.js Dev Tools" [ref=e81]
  - alert [ref=e85]
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { compressToEncodedURIComponent } from 'lz-string';
  3   | 
  4   | async function enterDemo(page: Page) {
  5   |   await page.goto('/');
> 6   |   await page.getByRole('button', { name: /Freelancer Demo/i }).click({ force: true });
      |                                                                ^ Error: locator.click: Test timeout of 30000ms exceeded.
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
  21  |   await page.getByRole('region', { name: 'Your site so far' }).getByRole('button', { name: blockName }).click();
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
```