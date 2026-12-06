# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: decide-layout.spec.ts >> resizing clamps by pointer and keyboard and persists after reload
- Location: e2e/decide-layout.spec.ts:88:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: mouse.move: Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - banner [ref=e3]:
      - generic [ref=e4]:
        - generic [ref=e9]:
          - text: Rhea
          - generic [ref=e10]: receipts for every requirement
        - navigation "Workflow steps" [ref=e11]:
          - button "1. Paste" [ref=e13] [cursor=pointer]:
            - generic [ref=e16]: "1."
            - generic [ref=e17]: Paste
          - button "2. Review" [ref=e20] [cursor=pointer]:
            - generic [ref=e24]: "2."
            - generic [ref=e25]: Review
          - button "3. Decide" [ref=e28]:
            - generic [ref=e32]: "3."
            - generic [ref=e33]: Decide
          - button "4. Brief" [ref=e36] [cursor=pointer]:
            - generic [ref=e41]: "4."
            - generic [ref=e42]: Brief
        - generic [ref=e43]:
          - generic [ref=e44]:
            - generic [ref=e45]: Layout Test
            - generic [ref=e46]: client
          - button "New" [ref=e47] [cursor=pointer]
          - button "Sign out" [ref=e52] [cursor=pointer]
    - main [ref=e57]:
      - generic [ref=e59]:
        - paragraph [ref=e60]: Preview stage open
        - generic [ref=e62]:
          - generic "Question progress" [ref=e63]:
            - paragraph [ref=e64]: Question 1 of 17
          - generic "Question progress" [ref=e65]:
            - button "Jump to question 1, Number of pages. Current" [ref=e66]:
              - generic [ref=e68]: Current
            - button "Jump to question 2, Who provides the text. Not answered" [ref=e69]:
              - generic [ref=e71]: Not answered
            - button "Jump to question 3, Who provides images and logo. Not answered" [ref=e72]:
              - generic [ref=e74]: Not answered
            - button "Jump to question 4, Budget range. Not answered" [ref=e75]:
              - generic [ref=e77]: Not answered
            - button "Jump to question 5, Timeline and deadline. Not answered" [ref=e78]:
              - generic [ref=e80]: Not answered
            - button "Jump to question 6, Domain and hosting. Not answered" [ref=e81]:
              - generic [ref=e83]: Not answered
            - button "Jump to question 7, Content editing after launch. Not answered" [ref=e84]:
              - generic [ref=e86]: Not answered
            - button "Jump to question 8, Online payments or shop. Not answered" [ref=e87]:
              - generic [ref=e89]: Not answered
            - button "Jump to question 9, Languages. Not answered" [ref=e90]:
              - generic [ref=e92]: Not answered
            - button "Jump to question 10, Mobile responsiveness. Not answered" [ref=e93]:
              - generic [ref=e95]: Not answered
            - button "Jump to question 11, Revision rounds. Not answered" [ref=e96]:
              - generic [ref=e98]: Not answered
            - button "Jump to question 12, Homepage introduction. Not answered" [ref=e99]:
              - generic [ref=e101]: Not answered
            - button "Jump to question 13, Visual style. Not answered" [ref=e102]:
              - generic [ref=e104]: Not answered
            - button "Jump to question 14, Blog or news section. Not answered" [ref=e105]:
              - generic [ref=e107]: Not answered
            - button "Jump to question 15, Search visibility (SEO). Not answered" [ref=e108]:
              - generic [ref=e110]: Not answered
            - button "Jump to question 16, Integrations (maps, social, analytics). Not answered" [ref=e111]:
              - generic [ref=e113]: Not answered
            - button "Jump to question 17, Maintenance after launch. Not answered" [ref=e114]:
              - generic [ref=e116]: Not answered
          - generic [ref=e117]:
            - generic [ref=e118]:
              - generic [ref=e119]:
                - generic [ref=e120]: Number of pages
                - generic [ref=e121]: Missing
              - generic [ref=e132]: Blocks work most
            - heading "How many pages should the website have?" [level=2] [ref=e133]
            - paragraph [ref=e134]: "Why it matters: Every extra page needs its own layout, copy, and mobile check before launch."
            - generic [ref=e135]:
              - 'button "A Common choice One scrolling page Time: Draft estimate Work: A single long page with its sections arranged vertically. Cost: Not priced" [ref=e136] [cursor=pointer]':
                - generic [ref=e137]:
                  - generic [ref=e138]: A
                  - generic [ref=e139]: Common choice
                - paragraph [ref=e140]: One scrolling page
                - generic [ref=e141]:
                  - generic [ref=e146]:
                    - strong [ref=e147]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e151]:
                    - strong [ref=e152]: "Work:"
                    - text: A single long page with its sections arranged vertically.
                  - generic [ref=e159]:
                    - strong [ref=e160]: "Cost:"
                    - text: Not priced
              - 'button "B Five pages Time: Draft estimate Work: Five distinct pages, each with a place in the navigation. Cost: Not priced" [ref=e161] [cursor=pointer]':
                - generic [ref=e162]: B
                - paragraph [ref=e164]: Five pages
                - generic [ref=e165]:
                  - generic [ref=e170]:
                    - strong [ref=e171]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e175]:
                    - strong [ref=e176]: "Work:"
                    - text: Five distinct pages, each with a place in the navigation.
                  - generic [ref=e183]:
                    - strong [ref=e184]: "Cost:"
                    - text: Not priced
              - 'button "C Eight or more pages with sub-pages Time: Draft estimate Work: A deeper page structure with sub-pages grouped under main pages. Cost: Not priced" [ref=e185] [cursor=pointer]':
                - generic [ref=e186]: C
                - paragraph [ref=e188]: Eight or more pages with sub-pages
                - generic [ref=e189]:
                  - generic [ref=e194]:
                    - strong [ref=e195]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e199]:
                    - strong [ref=e200]: "Work:"
                    - text: A deeper page structure with sub-pages grouped under main pages.
                  - generic [ref=e207]:
                    - strong [ref=e208]: "Cost:"
                    - text: Not priced
            - paragraph [ref=e209]: Rhea does not quote prices — cost lines are relative indications only, and the final price is agreed with the freelancer.
            - generic [ref=e210]:
              - generic [ref=e211]:
                - generic [ref=e212]: Write your own answer
                - textbox "Write your own answer" [ref=e213]:
                  - /placeholder: Or type your own answer…
                - button "Save custom" [disabled] [ref=e214] [cursor=pointer]
              - generic [ref=e215]:
                - generic [ref=e216]:
                  - button "Recommend for me" [ref=e217] [cursor=pointer]
                  - button "Decide later" [ref=e222] [cursor=pointer]
                - generic [ref=e226]:
                  - button "Back" [ref=e227] [cursor=pointer]
                  - button "View brief" [ref=e231] [cursor=pointer]
        - region "Option stage" [ref=e235]:
          - generic [ref=e236]:
            - generic [ref=e237]:
              - 'heading "Preview: Number of pages" [level=2] [ref=e238]'
              - group "Preview width" [ref=e239]:
                - button "30%" [ref=e240]
                - button "45%" [ref=e241]
                - button "60%" [ref=e242]
              - button "Close preview stage" [ref=e243]
            - tablist "Preview panel" [ref=e247]:
              - tab "Preview" [selected] [ref=e248]
              - tab "Site so far" [ref=e249]
          - tabpanel "Preview" [ref=e251]:
            - generic [ref=e254]:
              - paragraph [ref=e255]: Try clicking
              - region "Page camera preview" [ref=e257]:
                - paragraph [ref=e258]: Typical layout, for orientation. This is not your site.
                - generic [ref=e260]:
                  - generic "Typical website page" [ref=e262]:
                    - generic [ref=e263]: Header
                    - generic [ref=e275]: Hero
                    - generic [ref=e282]: Content
                    - generic [ref=e298]: Form
                    - generic [ref=e305]: Footer
                  - generic "Live option example" [ref=e313]:
                    - generic [ref=e316]:
                      - paragraph [ref=e317]: Example names
                      - tablist "Example pages" [ref=e318]:
                        - tab "Page 1" [selected] [ref=e319]
                      - tabpanel "Page 1" [ref=e320]:
                        - paragraph [ref=e321]: Example page 1
                - button "Back to full page" [ref=e326]
                - paragraph [ref=e327]: This is how the website content is divided into pages.
            - button "Freelancer rate (demo)" [ref=e329]
          - separator "Resize preview stage" [active] [ref=e330]
          - paragraph [ref=e331]: "Next topic: Number of pages options."
          - status [ref=e332]: … fps
  - generic [ref=e335]:
    - generic [ref=e336]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e338]:
      - button "Open Next.js Dev Tools" [ref=e339]
      - status [ref=e343]:
        - generic [ref=e346]:
          - text: Compiling
          - generic [ref=e347]:
            - generic [ref=e348]: .
            - generic [ref=e349]: .
            - generic [ref=e350]: .
  - alert [ref=e351]
```

# Test source

```ts
  2   | 
  3   | const viewports = [
  4   |   { width: 1440, height: 900 },
  5   |   { width: 1280, height: 720 },
  6   |   { width: 1024, height: 768 },
  7   |   { width: 853, height: 450 },
  8   |   { width: 390, height: 844 },
  9   | ];
  10  | 
  11  | async function openDecide(page: Page) {
  12  |   await page.route('**/api/questions', (route) => route.fulfill({
  13  |     status: 200,
  14  |     contentType: 'application/json',
  15  |     body: JSON.stringify({ source: 'engine' }),
  16  |   }));
  17  |   const response = await page.request.post('/api/auth/login', {
  18  |     data: {
  19  |       email: 'decide-layout@example.test',
  20  |       password: 'layout-test-password',
  21  |       name: 'Layout Test',
  22  |       role: 'client',
  23  |     },
  24  |   });
  25  |   expect(response.ok()).toBeTruthy();
  26  | 
  27  |   await page.goto('/');
  28  |   await page.getByRole('button', { name: 'Vague request' }).click();
  29  |   await page.getByRole('button', { name: 'Review my request' }).click();
  30  |   await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  31  |   await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  32  | }
  33  | 
  34  | test.describe('Decide responsive layout', () => {
  35  |   for (const viewport of viewports) {
  36  |     test(`${viewport.width}x${viewport.height} keeps the question usable`, async ({ page }) => {
  37  |       await page.setViewportSize(viewport);
  38  |       await openDecide(page);
  39  | 
  40  |       const panel = page.locator('.decide-question-panel');
  41  |       const heading = panel.locator('h2');
  42  |       const panelBox = await panel.boundingBox();
  43  |       const headingBox = await heading.boundingBox();
  44  |       expect(panelBox).not.toBeNull();
  45  |       expect(headingBox).not.toBeNull();
  46  |       expect(headingBox!.y).toBeGreaterThanOrEqual(panelBox!.y);
  47  |       expect(headingBox!.y + headingBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height);
  48  |       await expect(panel).toHaveJSProperty('scrollTop', 0);
  49  | 
  50  |       const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  51  |       const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  52  |       expect(documentWidth).toBeLessThanOrEqual(viewportWidth);
  53  | 
  54  |       if (viewport.width >= 1100) {
  55  |         const stage = page.locator('.decide-stage-panel');
  56  |         await expect(stage).toHaveAttribute('data-stage-open', 'true');
  57  |         const stageBox = await stage.boundingBox();
  58  |         const optionCards = panel.locator('button[aria-pressed]');
  59  |         for (let index = 0; index < await optionCards.count(); index += 1) {
  60  |           const optionBox = await optionCards.nth(index).boundingBox();
  61  |           expect(optionBox).not.toBeNull();
  62  |           expect(optionBox!.x + optionBox!.width).toBeLessThanOrEqual(stageBox!.x + 1);
  63  |         }
  64  |       }
  65  |     });
  66  |   }
  67  | });
  68  | 
  69  | test('stage stays fixed while the question panel scrolls', async ({ page }) => {
  70  |   await page.setViewportSize({ width: 1280, height: 720 });
  71  |   await openDecide(page);
  72  | 
  73  |   const stage = page.locator('.decide-stage-panel');
  74  |   const questionPanel = page.locator('.decide-question-panel');
  75  |   await page.waitForTimeout(700);
  76  |   const settledStageBox = await stage.boundingBox();
  77  |   const workspaceBox = await page.locator('.decide-workspace').boundingBox();
  78  | 
  79  |   await questionPanel.evaluate((element) => { element.scrollTop = 500; });
  80  |   await expect.poll(() => questionPanel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  81  | 
  82  |   const scrolledStageBox = await stage.boundingBox();
  83  |   expect(scrolledStageBox!.x).toBe(settledStageBox!.x);
  84  |   expect(scrolledStageBox!.y).toBe(workspaceBox!.y);
  85  |   expect(scrolledStageBox!.height).toBe(workspaceBox!.height);
  86  | });
  87  | 
  88  | test('resizing clamps by pointer and keyboard and persists after reload', async ({ page }) => {
  89  |   await page.setViewportSize({ width: 1280, height: 720 });
  90  |   await openDecide(page);
  91  |   const separator = page.getByRole('separator', { name: 'Resize preview stage' });
  92  | 
  93  |   await separator.focus();
  94  |   for (let press = 0; press < 20; press += 1) await page.keyboard.press('ArrowLeft');
  95  |   await expect(separator).toHaveAttribute('aria-valuenow', '60');
  96  |   for (let press = 0; press < 30; press += 1) await page.keyboard.press('ArrowRight');
  97  |   await expect(separator).toHaveAttribute('aria-valuenow', '28');
  98  | 
  99  |   const handle = await separator.boundingBox();
  100 |   await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + 40);
  101 |   await page.mouse.down();
> 102 |   await page.mouse.move(handle!.x - 120, handle!.y + 40, { steps: 8 });
      |                    ^ Error: mouse.move: Test timeout of 30000ms exceeded.
  103 |   await page.mouse.up();
  104 |   const resizedWidth = Number(await separator.getAttribute('aria-valuenow'));
  105 |   expect(resizedWidth).toBeGreaterThan(28);
  106 |   expect(resizedWidth).toBeLessThanOrEqual(60);
  107 | 
  108 |   await page.reload();
  109 |   await expect(page.locator('.decide-question-panel h2')).toBeVisible();
  110 |   await expect(page.getByRole('separator', { name: 'Resize preview stage' }))
  111 |     .toHaveAttribute('aria-valuenow', String(resizedWidth));
  112 | });
  113 | 
  114 | test('Escape closes and restores option focus; the edge tab reopens the stage', async ({ page }) => {
  115 |   await page.setViewportSize({ width: 1280, height: 720 });
  116 |   await openDecide(page);
  117 |   const option = page.locator('.decide-question-panel button[aria-pressed]').first();
  118 |   await option.focus();
  119 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  120 |   await page.keyboard.press('Escape');
  121 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'false');
  122 |   await expect(option).toBeFocused();
  123 | 
  124 |   await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  125 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  126 |   await page.getByRole('button', { name: 'Close preview stage' }).click();
  127 |   await expect(page.getByRole('button', { name: 'Reopen preview stage' })).toBeVisible();
  128 |   await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  129 |   await expect(page.locator('.decide-stage-panel')).toHaveAttribute('data-stage-open', 'true');
  130 | });
  131 | 
  132 | test('small screens use the keyboard-operable 35, 70, and 100 percent sheet snaps', async ({ page }) => {
  133 |   await page.setViewportSize({ width: 390, height: 844 });
  134 |   await openDecide(page);
  135 | 
  136 |   const option = page.locator('.decide-question-panel button[aria-pressed]').first();
  137 |   await option.focus();
  138 |   const stage = page.locator('.decide-stage-panel');
  139 |   await expect(stage).toHaveAttribute('data-stage-open', 'true');
  140 |   const handle = page.getByRole('button', { name: /Expand preview sheet/ });
  141 |   await expect(handle).toHaveAttribute('aria-label', 'Expand preview sheet; current height 35 percent');
  142 |   await handle.press('Enter');
  143 |   await expect(handle).toHaveAttribute('aria-label', 'Expand preview sheet; current height 70 percent');
  144 |   await handle.press('Enter');
  145 |   await expect(handle).toHaveAttribute('aria-label', 'Expand preview sheet; current height 100 percent');
  146 | });
  147 | 
  148 | test('records an open, resize, close, and reopen walkthrough', async ({ browser }, testInfo) => {
  149 |     test.setTimeout(60_000);
  150 |     const context = await browser.newContext({
  151 |       viewport: { width: 1280, height: 720 },
  152 |       deviceScaleFactor: 1.5,
  153 |       recordVideo: {
  154 |         dir: testInfo.outputPath('decide-layout-video'),
  155 |         size: { width: 1920, height: 1080 },
  156 |       },
  157 |     });
  158 |     const page = await context.newPage();
  159 |     await openDecide(page);
  160 |     await page.waitForTimeout(6_000);
  161 | 
  162 |     const separator = page.getByRole('separator', { name: 'Resize preview stage' });
  163 |     const box = await separator.boundingBox();
  164 |     await page.mouse.move(box!.x + 5, box!.y + 50);
  165 |     await page.mouse.down();
  166 |     await page.mouse.move(box!.x - 130, box!.y + 50, { steps: 10 });
  167 |     await page.mouse.up();
  168 |     await page.waitForTimeout(6_000);
  169 | 
  170 |     const wider = await separator.boundingBox();
  171 |     await page.mouse.move(wider!.x + 5, wider!.y + 50);
  172 |     await page.mouse.down();
  173 |     await page.mouse.move(wider!.x + 130, wider!.y + 50, { steps: 10 });
  174 |     await page.mouse.up();
  175 |     await page.waitForTimeout(6_000);
  176 | 
  177 |     await page.getByRole('button', { name: 'Close preview stage' }).click();
  178 |     await page.waitForTimeout(6_000);
  179 |     await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  180 |     await page.waitForTimeout(6_000);
  181 |     await context.close();
  182 | });
  183 | 
```