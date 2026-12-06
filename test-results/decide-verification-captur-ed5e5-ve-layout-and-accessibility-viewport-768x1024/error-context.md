# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: decide-verification.spec.ts >> captures all workflow screens and checks responsive layout and accessibility
- Location: e2e/decide-verification.spec.ts:85:1

# Error details

```
Test timeout of 90000ms exceeded.
```

```
Error: frame.evaluate: Test timeout of 90000ms exceeded.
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
            - generic [ref=e45]: Verification
            - generic [ref=e46]: client
          - button "Start a new request" [ref=e47] [cursor=pointer]
          - button "Sign out" [ref=e51] [cursor=pointer]
    - main [ref=e56]:
      - generic [ref=e58]:
        - paragraph [ref=e59]: Preview stage open
        - generic [ref=e61]:
          - generic "Question progress" [ref=e62]:
            - paragraph [ref=e63]: Question 1 of 17
          - generic "Question progress" [ref=e64]:
            - button "Jump to question 1, Number of pages. Current" [ref=e65]:
              - generic [ref=e67]: Current
            - button "Jump to question 2, Who provides the text. Not answered" [ref=e68]:
              - generic [ref=e70]: Not answered
            - button "Jump to question 3, Who provides images and logo. Not answered" [ref=e71]:
              - generic [ref=e73]: Not answered
            - button "Jump to question 4, Budget range. Not answered" [ref=e74]:
              - generic [ref=e76]: Not answered
            - button "Jump to question 5, Timeline and deadline. Not answered" [ref=e77]:
              - generic [ref=e79]: Not answered
            - button "Jump to question 6, Domain and hosting. Not answered" [ref=e80]:
              - generic [ref=e82]: Not answered
            - button "Jump to question 7, Content editing after launch. Not answered" [ref=e83]:
              - generic [ref=e85]: Not answered
            - button "Jump to question 8, Online payments or shop. Not answered" [ref=e86]:
              - generic [ref=e88]: Not answered
            - button "Jump to question 9, Languages. Not answered" [ref=e89]:
              - generic [ref=e91]: Not answered
            - button "Jump to question 10, Mobile responsiveness. Not answered" [ref=e92]:
              - generic [ref=e94]: Not answered
            - button "Jump to question 11, Revision rounds. Not answered" [ref=e95]:
              - generic [ref=e97]: Not answered
            - button "Jump to question 12, Homepage introduction. Not answered" [ref=e98]:
              - generic [ref=e100]: Not answered
            - button "Jump to question 13, Visual style. Not answered" [ref=e101]:
              - generic [ref=e103]: Not answered
            - button "Jump to question 14, Blog or news section. Not answered" [ref=e104]:
              - generic [ref=e106]: Not answered
            - button "Jump to question 15, Search visibility (SEO). Not answered" [ref=e107]:
              - generic [ref=e109]: Not answered
            - button "Jump to question 16, Integrations (maps, social, analytics). Not answered" [ref=e110]:
              - generic [ref=e112]: Not answered
            - button "Jump to question 17, Maintenance after launch. Not answered" [ref=e113]:
              - generic [ref=e115]: Not answered
          - generic [ref=e116]:
            - generic [ref=e117]:
              - generic [ref=e118]:
                - generic [ref=e119]: Number of pages
                - generic [ref=e120]: Missing
              - generic [ref=e131]: Blocks work most
            - heading "How many pages should the website have?" [level=2] [ref=e132]
            - paragraph [ref=e133]: "Why it matters: Every extra page needs its own layout, copy, and mobile check before launch."
            - generic [ref=e134]:
              - 'button "A Common choice One scrolling page Time: Draft estimate Work: A single long page with its sections arranged vertically. Cost: Not priced" [pressed] [ref=e135] [cursor=pointer]':
                - generic [ref=e136]:
                  - generic [ref=e137]: A
                  - generic [ref=e138]: Common choice
                - paragraph [ref=e139]: One scrolling page
                - generic [ref=e140]:
                  - generic [ref=e145]:
                    - strong [ref=e146]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e150]:
                    - strong [ref=e151]: "Work:"
                    - text: A single long page with its sections arranged vertically.
                  - generic [ref=e158]:
                    - strong [ref=e159]: "Cost:"
                    - text: Not priced
              - 'button "B Five pages Time: Draft estimate Work: Five distinct pages, each with a place in the navigation. Cost: Not priced" [active] [pressed] [ref=e160] [cursor=pointer]':
                - generic [ref=e161]: B
                - paragraph [ref=e163]: Five pages
                - generic [ref=e164]:
                  - generic [ref=e169]:
                    - strong [ref=e170]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e174]:
                    - strong [ref=e175]: "Work:"
                    - text: Five distinct pages, each with a place in the navigation.
                  - generic [ref=e182]:
                    - strong [ref=e183]: "Cost:"
                    - text: Not priced
              - 'button "C Eight or more pages with sub-pages Time: Draft estimate Work: A deeper page structure with sub-pages grouped under main pages. Cost: Not priced" [ref=e184] [cursor=pointer]':
                - generic [ref=e185]: C
                - paragraph [ref=e187]: Eight or more pages with sub-pages
                - generic [ref=e188]:
                  - generic [ref=e193]:
                    - strong [ref=e194]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e198]:
                    - strong [ref=e199]: "Work:"
                    - text: A deeper page structure with sub-pages grouped under main pages.
                  - generic [ref=e206]:
                    - strong [ref=e207]: "Cost:"
                    - text: Not priced
            - paragraph [ref=e208]: Rhea does not quote prices — cost lines are relative indications only, and the final price is agreed with the freelancer.
            - generic [ref=e209]:
              - generic [ref=e210]:
                - generic [ref=e211]: Write your own answer
                - textbox "Write your own answer" [ref=e212]:
                  - /placeholder: Or type your own answer…
                - button "Save custom" [disabled] [ref=e213] [cursor=pointer]
              - generic [ref=e214]:
                - generic [ref=e215]:
                  - button "Recommend for me" [ref=e216] [cursor=pointer]
                  - button "Decide later" [ref=e221] [cursor=pointer]
                - generic [ref=e225]:
                  - button "Back" [ref=e226] [cursor=pointer]
                  - button "View brief" [ref=e230] [cursor=pointer]
        - region "Option stage" [ref=e234]:
          - button "Expand preview sheet; current height 35 percent" [ref=e235]
          - generic [ref=e237]:
            - generic [ref=e238]:
              - 'heading "Preview: Number of pages" [level=2] [ref=e239]'
              - button "Close preview stage" [ref=e240]
            - tablist "Preview panel" [ref=e244]:
              - tab "Preview" [selected] [ref=e245]
              - tab "Site so far" [ref=e246]
          - tabpanel "Preview" [ref=e248]:
            - generic "Option comparison" [ref=e251]:
              - generic [ref=e252]:
                - region "Option A comparison" [ref=e253]:
                  - generic [ref=e254]:
                    - heading "Option A" [level=3] [ref=e255]
                    - button "Unpin" [ref=e256]
                  - 'region "Option A: One scrolling page" [ref=e257]':
                    - generic [ref=e258]:
                      - generic [ref=e259]:
                        - generic [ref=e260]: Preview width
                        - group "Preview width" [ref=e261]:
                          - button "Desktop" [pressed] [ref=e262]
                          - button "Mobile" [ref=e263]
                      - generic [ref=e265]:
                        - paragraph [ref=e266]: Example names
                        - tablist "Example pages" [ref=e267]:
                          - tab "Page 1" [selected] [ref=e268]
                        - tabpanel "Page 1" [ref=e269]:
                          - paragraph [ref=e270]: Example page 1
                      - paragraph [ref=e274]: Example of this option. Look and style are decided separately.
                    - paragraph [ref=e275]: A single page layout with 1 page.
                    - generic [ref=e276]:
                      - 'generic "Effort: low" [ref=e277]'
                      - generic [ref=e282]: Typical 2 to 4 hours
                      - generic [ref=e283]: Draft estimate
                  - button "Choose this" [ref=e284]
                - region "Option B comparison" [ref=e285]:
                  - generic [ref=e286]:
                    - heading "Option B" [level=3] [ref=e287]
                    - button "Unpin" [ref=e288]
                  - 'region "Option B: Five pages" [ref=e289]':
                    - generic [ref=e290]:
                      - generic [ref=e291]:
                        - generic [ref=e292]: Preview width
                        - group "Preview width" [ref=e293]:
                          - button "Desktop" [pressed] [ref=e294]
                          - button "Mobile" [ref=e295]
                      - generic [ref=e297]:
                        - paragraph [ref=e298]: Example names
                        - tablist "Example pages" [ref=e299]:
                          - tab "Page 1" [selected] [ref=e300]
                          - tab "Page 2" [ref=e301]
                          - tab "Page 3" [ref=e302]
                          - tab "Page 4" [ref=e303]
                          - tab "Page 5" [ref=e304]
                        - tabpanel "Page 1" [ref=e305]:
                          - paragraph [ref=e306]: Example page 1
                      - paragraph [ref=e310]: Example of this option. Look and style are decided separately.
                    - paragraph [ref=e311]: A standard page layout with 5 pages.
                    - generic [ref=e312]:
                      - 'generic "Effort: medium" [ref=e313]'
                      - generic [ref=e318]: Typical 5 to 10 hours
                      - generic [ref=e319]: Draft estimate
                  - button "Choose this" [ref=e320]
              - paragraph [ref=e321]: Option B takes about 3 to 6 more hours than Option A.
            - button "Freelancer rate (demo)" [ref=e323]
          - paragraph [ref=e324]: Comparing option A and option B
          - status [ref=e325]: 48 fps
  - generic [ref=e328]:
    - generic [ref=e329]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e331]:
      - button "Open Next.js Dev Tools" [ref=e332]
      - status [ref=e336]:
        - generic [ref=e339]:
          - text: Compiling
          - generic [ref=e340]:
            - generic [ref=e341]: .
            - generic [ref=e342]: .
            - generic [ref=e343]: .
  - alert [ref=e344]
```

# Test source

```ts
  1   | import AxeBuilder from '@axe-core/playwright';
  2   | import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
  3   | import { mkdir } from 'node:fs/promises';
  4   | import path from 'node:path';
  5   | 
  6   | const viewports = {
  7   |   'viewport-1440x900': { width: 1440, height: 900 },
  8   |   'viewport-1280x720': { width: 1280, height: 720 },
  9   |   'viewport-1024x768': { width: 1024, height: 768 },
  10  |   'viewport-853x450': { width: 853, height: 450 },
  11  |   'viewport-768x1024': { width: 768, height: 1024 },
  12  |   'viewport-390x844': { width: 390, height: 844 },
  13  | } as const;
  14  | 
  15  | type ViewportProject = keyof typeof viewports;
  16  | 
  17  | const screenshotsDir = path.resolve('e2e/screenshots');
  18  | const videosDir = path.resolve('e2e/videos');
  19  | 
  20  | async function enterPaste(page: Page) {
  21  |   await page.route('**/api/questions', (route) => route.fulfill({
  22  |     status: 200,
  23  |     contentType: 'application/json',
  24  |     body: JSON.stringify({ source: 'engine' }),
  25  |   }));
  26  |   const response = await page.request.post('/api/auth/login', {
  27  |     data: {
  28  |       email: 'decide-verification@example.test',
  29  |       password: 'decide-verification-password',
  30  |       name: 'Verification',
  31  |       role: 'client',
  32  |     },
  33  |   });
  34  |   expect(response.ok()).toBeTruthy();
  35  |   await page.goto('/');
  36  |   await page.getByRole('button', { name: 'Vague request' }).click();
  37  |   await expect(page.getByLabel('Client project request')).toBeVisible();
  38  | }
  39  | 
  40  | async function ensureStageOpen(page: Page) {
  41  |   const stage = page.locator('.decide-stage-panel');
  42  |   if (await stage.getAttribute('data-stage-open') !== 'true') {
  43  |     await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  44  |   }
  45  |   await expect(stage).toHaveAttribute('data-stage-open', 'true');
  46  |   await expect(stage).toBeVisible();
  47  |   return stage;
  48  | }
  49  | 
  50  | async function assertNoHorizontalOverflow(page: Page) {
  51  |   const { clientWidth, scrollWidth } = await page.evaluate(() => ({
  52  |     clientWidth: document.documentElement.clientWidth,
  53  |     scrollWidth: document.documentElement.scrollWidth,
  54  |   }));
  55  |   expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  56  | }
  57  | 
  58  | async function collectAccessibilityViolations(page: Page, state: string) {
> 59  |   const results = await new AxeBuilder({ page }).analyze();
      |                   ^ Error: frame.evaluate: Test timeout of 90000ms exceeded.
  60  |   return results.violations.map((violation) =>
  61  |     `${state}: ${violation.id} (${violation.impact}) — ${violation.nodes.map((node) =>
  62  |       `${node.target.join(' ')}: ${node.any.map((check) => check.message).join('; ')}`
  63  |     ).join(' | ')}`
  64  |   );
  65  | }
  66  | 
  67  | async function saveFullPage(page: Page, viewportName: string, screenName: string) {
  68  |   const directory = path.join(screenshotsDir, viewportName);
  69  |   await mkdir(directory, { recursive: true });
  70  |   await page.screenshot({
  71  |     path: path.join(directory, `${screenName}.png`),
  72  |     fullPage: true,
  73  |     animations: 'disabled',
  74  |   });
  75  | }
  76  | 
  77  | function getViewport(testInfo: TestInfo) {
  78  |   return viewports[testInfo.project.name as ViewportProject];
  79  | }
  80  | 
  81  | async function waitForMotion(page: Page, milliseconds = 800) {
  82  |   await page.waitForTimeout(milliseconds);
  83  | }
  84  | 
  85  | test('captures all workflow screens and checks responsive layout and accessibility', async ({ page }, testInfo) => {
  86  |   test.setTimeout(90_000);
  87  |   const viewport = getViewport(testInfo);
  88  |   const viewportName = testInfo.project.name.replace(/^viewport-/, '');
  89  |   const accessibilityViolations = [];
  90  |   await enterPaste(page);
  91  | 
  92  |   await assertNoHorizontalOverflow(page);
  93  |   await saveFullPage(page, viewportName, 'paste');
  94  |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Paste`));
  95  | 
  96  |   await page.getByRole('button', { name: 'Review my request' }).click();
  97  |   await expect(page.getByRole('heading', { name: 'What your request proves.' })).toBeVisible();
  98  |   await assertNoHorizontalOverflow(page);
  99  |   await saveFullPage(page, viewportName, 'review');
  100 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Review`));
  101 | 
  102 |   await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  103 |   const questionPanel = page.locator('.decide-question-panel');
  104 |   const questionHeading = questionPanel.locator('h2');
  105 |   await expect(questionHeading).toBeVisible();
  106 |   await expect.poll(() => questionPanel.evaluate((panel) => panel.scrollTop)).toBe(0);
  107 |   const [panelBox, headingBox] = await Promise.all([
  108 |     questionPanel.boundingBox(),
  109 |     questionHeading.boundingBox(),
  110 |   ]);
  111 |   expect(panelBox).not.toBeNull();
  112 |   expect(headingBox).not.toBeNull();
  113 |   expect(headingBox!.y).toBeGreaterThanOrEqual(panelBox!.y);
  114 |   expect(headingBox!.y + headingBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height);
  115 | 
  116 |   const stage = await ensureStageOpen(page);
  117 |   await waitForMotion(page);
  118 |   const workspace = page.locator('.decide-workspace');
  119 |   const [stageBox, workspaceBox] = await Promise.all([
  120 |     stage.boundingBox(),
  121 |     workspace.boundingBox(),
  122 |   ]);
  123 |   expect(stageBox).not.toBeNull();
  124 |   expect(workspaceBox).not.toBeNull();
  125 |   expect(Math.abs(stageBox!.height - workspaceBox!.height)).toBeLessThanOrEqual(1);
  126 | 
  127 |   if (viewport.width >= 1100) {
  128 |     const optionCards = questionPanel.locator('button[aria-pressed]');
  129 |     for (let index = 0; index < await optionCards.count(); index += 1) {
  130 |       const optionBox = await optionCards.nth(index).boundingBox();
  131 |       expect(optionBox).not.toBeNull();
  132 |       expect(optionBox!.x + optionBox!.width).toBeLessThanOrEqual(stageBox!.x + 1);
  133 |     }
  134 |   }
  135 | 
  136 |   await assertNoHorizontalOverflow(page);
  137 |   await saveFullPage(page, viewportName, 'decide-stage-open');
  138 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with Preview open`));
  139 |   const firstOption = questionPanel.locator('button[aria-pressed]').first();
  140 |   await firstOption.focus();
  141 |   await expect(stage).toHaveAttribute('data-stage-mode', 'previewing');
  142 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with option previewing`));
  143 |   await stage.locator('h2').focus();
  144 |   await expect(stage).toHaveAttribute('data-stage-mode', 'explaining');
  145 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide explaining`));
  146 | 
  147 |   await page.getByRole('tab', { name: 'Site so far' }).click();
  148 |   await expect(page.getByRole('heading', { name: 'Your site so far' })).toBeVisible();
  149 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with Site so far open`));
  150 |   await page.getByRole('tab', { name: 'Preview' }).click();
  151 |   const optionCards = questionPanel.locator('button[aria-pressed]');
  152 |   await optionCards.nth(0).focus();
  153 |   await page.keyboard.press('Enter');
  154 |   await optionCards.nth(1).focus();
  155 |   await page.keyboard.press('Enter');
  156 |   await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  157 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide compare mode`));
  158 | 
  159 |   await page.getByRole('button', { name: 'Close preview stage' }).click();
```