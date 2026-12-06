# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: stage-camera.spec.ts >> zooms the mini page into its live example and shows a process strip
- Location: e2e/stage-camera.spec.ts:39:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('[data-camera-phase="overview"]')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('[data-camera-phase="overview"]') with timeout 5000ms
  - waiting for locator('[data-camera-phase="overview"]')

```

```yaml
- banner:
  - text: Rhea receipts for every requirement
  - navigation "Workflow steps":
    - button "1. Paste"
    - button "2. Review"
    - button "3. Decide"
    - button "4. Brief"
  - text: Stage Camera Test client
  - button "New"
  - button "Sign out"
- main:
  - paragraph: Preview stage open
  - paragraph: Question 1 of 17
  - button "Jump to question 1, Number of pages. Current": Current
  - button "Jump to question 2, Who provides the text. Not answered": Not answered
  - button "Jump to question 3, Who provides images and logo. Not answered": Not answered
  - button "Jump to question 4, Budget range. Not answered": Not answered
  - button "Jump to question 5, Timeline and deadline. Not answered": Not answered
  - button "Jump to question 6, Domain and hosting. Not answered": Not answered
  - button "Jump to question 7, Content editing after launch. Not answered": Not answered
  - button "Jump to question 8, Online payments or shop. Not answered": Not answered
  - button "Jump to question 9, Languages. Not answered": Not answered
  - button "Jump to question 10, Mobile responsiveness. Not answered": Not answered
  - button "Jump to question 11, Revision rounds. Not answered": Not answered
  - button "Jump to question 12, Homepage introduction. Not answered": Not answered
  - button "Jump to question 13, Visual style. Not answered": Not answered
  - button "Jump to question 14, Blog or news section. Not answered": Not answered
  - button "Jump to question 15, Search visibility (SEO). Not answered": Not answered
  - button "Jump to question 16, Integrations (maps, social, analytics). Not answered": Not answered
  - button "Jump to question 17, Maintenance after launch. Not answered": Not answered
  - text: Number of pages Missing Blocks work most
  - heading "How many pages should the website have?" [level=2]
  - paragraph: "Why it matters: Every extra page needs its own layout, copy, and mobile check before launch."
  - 'button "A Common choice One scrolling page Time: Draft estimate Work: A single long page with its sections arranged vertically. Cost: Not priced"':
    - text: A Common choice
    - paragraph: One scrolling page
    - strong: "Time:"
    - text: Draft estimate
    - strong: "Work:"
    - text: A single long page with its sections arranged vertically.
    - strong: "Cost:"
    - text: Not priced
  - 'button "B Five pages Time: Draft estimate Work: Five distinct pages, each with a place in the navigation. Cost: Not priced"':
    - text: B
    - paragraph: Five pages
    - strong: "Time:"
    - text: Draft estimate
    - strong: "Work:"
    - text: Five distinct pages, each with a place in the navigation.
    - strong: "Cost:"
    - text: Not priced
  - 'button "C Eight or more pages with sub-pages Time: Draft estimate Work: A deeper page structure with sub-pages grouped under main pages. Cost: Not priced"':
    - text: C
    - paragraph: Eight or more pages with sub-pages
    - strong: "Time:"
    - text: Draft estimate
    - strong: "Work:"
    - text: A deeper page structure with sub-pages grouped under main pages.
    - strong: "Cost:"
    - text: Not priced
  - paragraph: Rhea does not quote prices — cost lines are relative indications only, and the final price is agreed with the freelancer.
  - text: Write your own answer
  - textbox "Write your own answer":
    - /placeholder: Or type your own answer…
  - button "Save custom" [disabled]
  - button "Recommend for me"
  - button "Decide later"
  - button "Back"
  - button "View brief"
  - region "Option stage":
    - 'heading "Preview: Number of pages" [level=2]'
    - group "Preview width":
      - button "30%"
      - button "45%" [pressed]
      - button "60%"
    - button "Close preview stage"
    - tablist "Preview panel":
      - tab "Preview" [selected]
      - tab "Site so far"
    - tabpanel "Preview":
      - paragraph: Try clicking
      - region "Page camera preview":
        - paragraph: Typical layout, for orientation. This is not your site.
        - text: Header Hero Content Form Footer
        - paragraph: Example names
        - tablist "Example pages":
          - tab "Page 1" [selected]
        - tabpanel "Page 1":
          - paragraph: Example page 1
        - button "Back to full page"
        - paragraph: This is how the website content is divided into pages.
      - button "Freelancer rate (demo)"
    - separator "Resize preview stage"
    - paragraph: "Next topic: Number of pages options."
    - status: 31 fps
- alert
```

# Test source

```ts
  1  | import path from 'node:path';
  2  | import { expect, test, type BrowserContext, type Page } from '@playwright/test';
  3  | 
  4  | async function openDecide(page: Page) {
  5  |   await page.route('**/api/questions', (route) => route.fulfill({
  6  |     status: 200,
  7  |     contentType: 'application/json',
  8  |     body: JSON.stringify({ source: 'engine' }),
  9  |   }));
  10 |   const response = await page.request.post('/api/auth/login', {
  11 |     data: {
  12 |       email: 'stage-camera@example.test',
  13 |       password: 'stage-camera-test-password',
  14 |       name: 'Stage Camera Test',
  15 |       role: 'client',
  16 |     },
  17 |   });
  18 |   expect(response.ok()).toBeTruthy();
  19 | 
  20 |   await page.goto('/');
  21 |   await page.getByRole('button', { name: 'Vague request' }).click();
  22 |   await page.getByRole('button', { name: 'Review my request' }).click();
  23 |   await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  24 |   await expect(page.locator('.decide-question-panel h2')).toContainText('pages');
  25 | }
  26 | 
  27 | async function capturePhase(page: Page, phase: string) {
> 28 |   await expect(page.locator(`[data-camera-phase="${phase}"]`)).toBeVisible();
     |                                                                ^ Error: expect(locator).toBeVisible() failed
  29 |   await page.screenshot({
  30 |     path: path.resolve('e2e/screenshots', `mini-page-${phase}.png`),
  31 |     fullPage: false,
  32 |   });
  33 | }
  34 | 
  35 | async function closeContext(context: BrowserContext) {
  36 |   await context.close();
  37 | }
  38 | 
  39 | test('zooms the mini page into its live example and shows a process strip', async ({ browser }, testInfo) => {
  40 |   test.setTimeout(60_000);
  41 |   const context = await browser.newContext({
  42 |     viewport: { width: 1280, height: 720 },
  43 |     deviceScaleFactor: 1.5,
  44 |     recordVideo: {
  45 |       dir: testInfo.outputPath('stage-camera-video'),
  46 |       size: { width: 1920, height: 1080 },
  47 |     },
  48 |   });
  49 |   const page = await context.newPage();
  50 |   await openDecide(page);
  51 | 
  52 |   const camera = page.locator('[data-camera-phase]');
  53 |   await capturePhase(page, 'overview');
  54 |   await expect(camera).toHaveAttribute('data-camera-phase', 'zooming');
  55 |   await capturePhase(page, 'zooming');
  56 |   await expect(camera).toHaveAttribute('data-camera-phase', 'live', { timeout: 5_000 });
  57 |   await capturePhase(page, 'live');
  58 |   await page.waitForTimeout(5_000);
  59 | 
  60 |   await page.getByRole('button', { name: /Jump to question \d+, Who provides the text/ }).click();
  61 |   await expect(page.locator('.decide-stage-panel')).toContainText('Adds time');
  62 |   await expect(page.locator('.decide-stage-panel')).toContainText('Freelancer');
  63 |   await page.waitForTimeout(8_000);
  64 | 
  65 |   await page.getByRole('button', { name: 'Close preview stage' }).click();
  66 |   await page.waitForTimeout(3_000);
  67 |   await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  68 |   await page.waitForTimeout(10_000);
  69 |   await page.waitForTimeout(5_000);
  70 |   await closeContext(context);
  71 | });
  72 | 
```