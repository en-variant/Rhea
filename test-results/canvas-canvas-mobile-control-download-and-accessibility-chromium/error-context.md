# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: canvas.spec.ts >> canvas mobile control, download, and accessibility
- Location: e2e/canvas.spec.ts:10:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByLabel('Site canvas')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByLabel('Site canvas') with timeout 5000ms
  - waiting for getByLabel('Site canvas')

```

```yaml
- banner:
  - text: Rhea receipts for every requirement
  - navigation "Workflow steps":
    - button "1. Paste"
    - button "2. Review"
    - button "3. Decide"
    - button "4. Brief"
  - text: Chandan (Team Lead) freelancer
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
    - status: 26 fps
- alert
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | import AxeBuilder from '@axe-core/playwright';
  3  | 
  4  | async function enterDemo(page: import('@playwright/test').Page) {
  5  |   await page.goto('/');
  6  |   const demo = page.getByRole('button', { name: /Freelancer Demo/i });
  7  |   await demo.click({ force: true });
  8  | }
  9  | 
  10 | test('canvas mobile control, download, and accessibility', async ({ page }) => {
  11 |   test.setTimeout(60_000);
  12 |   await enterDemo(page);
  13 | 
  14 |   const request = page.getByLabel('Client project request');
  15 |   await request.fill('Build a modern website quickly. It should have a menu and a contact form.');
  16 |   await page.getByRole('button', { name: 'Review my request' }).click();
  17 |   await page.getByRole('button', { name: /Ask me the right questions|Build confirmed brief/i }).click();
  18 | 
> 19 |   await expect(page.getByLabel('Site canvas')).toBeVisible();
     |                                                ^ Error: expect(locator).toBeVisible() failed
  20 | 
  21 |   const pagesBlock = page.locator('[data-topic~="pages"] button').first();
  22 |   await pagesBlock.click();
  23 |   await expect(page.getByRole('region', { name: /Editor for Number of pages/i })).toBeVisible();
  24 |   const editor = page.getByRole('region', { name: /Editor for Number of pages/i });
  25 |   const fivePages = editor.getByRole('button', { name: /Up to 5 core pages/i });
  26 |   await fivePages.hover();
  27 |   await expect(page.locator('[data-topic~="pages"]')).toHaveAttribute('data-state', 'previewing');
  28 |   await fivePages.click();
  29 |   await expect(page.locator('[data-topic~="pages"]')).toHaveAttribute('data-state', 'confirmed');
  30 |   await expect(page.locator('[data-topic~="pages"]')).toContainText('Home');
  31 |   await expect(page.locator('[data-topic~="pages"]')).toContainText('Contact');
  32 | 
  33 |   await page.getByRole('button', { name: 'Switch to mobile' }).click();
  34 |   await expect(page.locator('[data-device="mobile"]')).toBeVisible();
  35 | 
  36 |   const downloadPromise = page.waitForEvent('download');
  37 |   await page.getByRole('button', { name: 'Download picture' }).click();
  38 |   const download = await downloadPromise;
  39 |   expect(download.suggestedFilename()).toBe('rhea-layout-reference.png');
  40 | 
  41 |   const axe = await new AxeBuilder({ page }).analyze();
  42 |   expect(axe.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
  43 | });
  44 | 
  45 | test('canvas and whole flow remain keyboard usable', async ({ page }) => {
  46 |   await enterDemo(page);
  47 |   await page.keyboard.press('Tab');
  48 |   await page.keyboard.press('Enter');
  49 | 
  50 |   const request = page.getByLabel('Client project request');
  51 |   await request.fill('Build a modern website quickly. It should have a menu and a contact form.');
  52 |   await page.getByRole('button', { name: 'Review my request' }).focus();
  53 |   await page.keyboard.press('Enter');
  54 | 
  55 |   await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
  56 | });
  57 | 
```