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
Error: page.waitForTimeout: Test timeout of 90000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - banner [ref=e3]:
      - generic [ref=e4]:
        - generic [ref=e5]: Rhea
        - navigation "Workflow steps" [ref=e10]:
          - button "Paste" [ref=e12] [cursor=pointer]
          - button "Review" [ref=e18] [cursor=pointer]
          - button "Decide" [ref=e25]
          - button "Brief" [ref=e32] [cursor=pointer]
        - generic [ref=e38]:
          - button "Start a new request" [ref=e39] [cursor=pointer]
          - button "Sign out" [ref=e43] [cursor=pointer]
    - main [ref=e48]:
      - generic [ref=e50]:
        - paragraph [ref=e51]: Preview stage open
        - generic [ref=e53]:
          - generic "Question progress" [ref=e54]:
            - paragraph [ref=e55]: Question 1 of 17
          - generic "Question progress" [ref=e56]:
            - button "Jump to question 1, Number of pages. Current" [ref=e57]:
              - generic [ref=e59]: Current
            - button "Jump to question 2, Who provides the text. Not answered" [ref=e60]:
              - generic [ref=e62]: Not answered
            - button "Jump to question 3, Who provides images and logo. Not answered" [ref=e63]:
              - generic [ref=e65]: Not answered
            - button "Jump to question 4, Budget range. Not answered" [ref=e66]:
              - generic [ref=e68]: Not answered
            - button "Jump to question 5, Timeline and deadline. Not answered" [ref=e69]:
              - generic [ref=e71]: Not answered
            - button "Jump to question 6, Domain and hosting. Not answered" [ref=e72]:
              - generic [ref=e74]: Not answered
            - button "Jump to question 7, Content editing after launch. Not answered" [ref=e75]:
              - generic [ref=e77]: Not answered
            - button "Jump to question 8, Online payments or shop. Not answered" [ref=e78]:
              - generic [ref=e80]: Not answered
            - button "Jump to question 9, Languages. Not answered" [ref=e81]:
              - generic [ref=e83]: Not answered
            - button "Jump to question 10, Mobile responsiveness. Not answered" [ref=e84]:
              - generic [ref=e86]: Not answered
            - button "Jump to question 11, Revision rounds. Not answered" [ref=e87]:
              - generic [ref=e89]: Not answered
            - button "Jump to question 12, Homepage introduction. Not answered" [ref=e90]:
              - generic [ref=e92]: Not answered
            - button "Jump to question 13, Visual style. Not answered" [ref=e93]:
              - generic [ref=e95]: Not answered
            - button "Jump to question 14, Blog or news section. Not answered" [ref=e96]:
              - generic [ref=e98]: Not answered
            - button "Jump to question 15, Search visibility (SEO). Not answered" [ref=e99]:
              - generic [ref=e101]: Not answered
            - button "Jump to question 16, Integrations (maps, social, analytics). Not answered" [ref=e102]:
              - generic [ref=e104]: Not answered
            - button "Jump to question 17, Maintenance after launch. Not answered" [ref=e105]:
              - generic [ref=e107]: Not answered
          - generic [ref=e108]:
            - generic [ref=e109]:
              - generic [ref=e110]:
                - generic [ref=e111]: Number of pages
                - generic [ref=e112]: Missing
              - generic [ref=e123]: Blocks work most
            - heading "How many pages should the website have?" [level=2] [ref=e124]
            - paragraph [ref=e125]: "Why it matters: Every extra page needs its own layout, copy, and mobile check before launch."
            - generic [ref=e126]:
              - 'button "A Common choice One scrolling page Time: Draft estimate Work: A single long page with its sections arranged vertically. Cost: Not priced" [ref=e127] [cursor=pointer]':
                - generic [ref=e128]:
                  - generic [ref=e129]: A
                  - generic [ref=e130]: Common choice
                - paragraph [ref=e131]: One scrolling page
                - generic [ref=e132]:
                  - generic [ref=e137]:
                    - strong [ref=e138]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e142]:
                    - strong [ref=e143]: "Work:"
                    - text: A single long page with its sections arranged vertically.
                  - generic [ref=e150]:
                    - strong [ref=e151]: "Cost:"
                    - text: Not priced
              - 'button "B Five pages Time: Draft estimate Work: Five distinct pages, each with a place in the navigation. Cost: Not priced" [ref=e152] [cursor=pointer]':
                - generic [ref=e153]: B
                - paragraph [ref=e155]: Five pages
                - generic [ref=e156]:
                  - generic [ref=e161]:
                    - strong [ref=e162]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e166]:
                    - strong [ref=e167]: "Work:"
                    - text: Five distinct pages, each with a place in the navigation.
                  - generic [ref=e174]:
                    - strong [ref=e175]: "Cost:"
                    - text: Not priced
              - 'button "C Eight or more pages with sub-pages Time: Draft estimate Work: A deeper page structure with sub-pages grouped under main pages. Cost: Not priced" [ref=e176] [cursor=pointer]':
                - generic [ref=e177]: C
                - paragraph [ref=e179]: Eight or more pages with sub-pages
                - generic [ref=e180]:
                  - generic [ref=e185]:
                    - strong [ref=e186]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e190]:
                    - strong [ref=e191]: "Work:"
                    - text: A deeper page structure with sub-pages grouped under main pages.
                  - generic [ref=e198]:
                    - strong [ref=e199]: "Cost:"
                    - text: Not priced
            - paragraph [ref=e200]: Rhea does not quote prices — cost lines are relative indications only, and the final price is agreed with the freelancer.
            - generic [ref=e201]:
              - generic [ref=e202]:
                - generic [ref=e203]: Write your own answer
                - textbox "Write your own answer" [ref=e204]:
                  - /placeholder: Or type your own answer…
                - button "Save custom" [disabled] [ref=e205] [cursor=pointer]
              - generic [ref=e206]:
                - generic [ref=e207]:
                  - button "Recommend for me" [ref=e208] [cursor=pointer]
                  - button "Decide later" [ref=e213] [cursor=pointer]
                - generic [ref=e217]:
                  - button "Back" [ref=e218] [cursor=pointer]
                  - button "View brief" [ref=e222] [cursor=pointer]
        - region "Option stage" [ref=e226]:
          - button "Expand preview sheet; current height 35 percent" [ref=e227]
          - generic [ref=e229]:
            - generic [ref=e230]:
              - 'heading "Preview: Number of pages" [active] [level=2] [ref=e231]'
              - button "Close preview stage" [ref=e232]
            - tablist "Preview panel" [ref=e236]:
              - tab "Preview" [selected] [ref=e237]
              - tab "Site so far" [ref=e238]
          - tabpanel "Preview" [ref=e240]:
            - generic [ref=e243]:
              - paragraph [ref=e244]: Try clicking
              - region "Page camera preview" [ref=e246]:
                - paragraph [ref=e247]: Typical layout, for orientation. This is not your site.
                - generic [ref=e249]:
                  - generic "Typical website page" [ref=e251]:
                    - generic [ref=e252]: Header
                    - generic [ref=e264]: Hero
                    - generic [ref=e271]: Content
                    - generic [ref=e287]: Form
                    - generic [ref=e294]: Footer
                  - generic "Live option example" [ref=e302]:
                    - generic [ref=e305]:
                      - paragraph [ref=e306]: Example names
                      - tablist "Example pages" [ref=e307]:
                        - tab "Page 1" [selected] [ref=e308]
                      - tabpanel "Page 1" [ref=e309]:
                        - paragraph [ref=e310]: Example page 1
                - button "Back to full page" [ref=e315]
                - paragraph [ref=e316]: This is how the website content is divided into pages.
            - button "Freelancer rate (demo)" [ref=e318]
          - paragraph [ref=e319]: "Next topic: Number of pages options."
          - status [ref=e320]: … fps
  - generic [ref=e323]:
    - generic [ref=e324]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e326]:
      - button "Open Next.js Dev Tools" [ref=e327]
      - status [ref=e331]:
        - generic [ref=e334]:
          - text: Compiling
          - generic [ref=e335]:
            - generic [ref=e336]: .
            - generic [ref=e337]: .
            - generic [ref=e338]: .
  - alert [ref=e339]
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
  59  |   const results = await new AxeBuilder({ page }).analyze();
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
> 82  |   await page.waitForTimeout(milliseconds);
      |              ^ Error: page.waitForTimeout: Test timeout of 90000ms exceeded.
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
  160 |   await expect(stage).toHaveAttribute('data-stage-open', 'false');
  161 |   const edgeTab = page.getByRole('button', { name: 'Reopen preview stage' });
  162 |   await expect(edgeTab).toBeVisible();
  163 |   await assertNoHorizontalOverflow(page);
  164 |   await saveFullPage(page, viewportName, 'decide-stage-closed');
  165 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Decide with stage closed`));
  166 | 
  167 |   await page.getByRole('button', { name: 'View brief' }).click();
  168 |   await expect(page.getByRole('heading', { name: 'Built strictly from confirmed facts.' })).toBeVisible();
  169 |   await assertNoHorizontalOverflow(page);
  170 |   const colourToggle = page.getByRole('button', { name: 'Check without colour' });
  171 |   await expect(colourToggle).toBeVisible();
  172 |   await saveFullPage(page, viewportName, 'brief');
  173 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Brief`));
  174 |   await colourToggle.focus();
  175 |   await page.keyboard.press('Enter');
  176 |   await expect(colourToggle).toHaveAttribute('aria-pressed', 'true');
  177 |   await expect(page.getByText('To be confirmed').first()).toBeVisible();
  178 |   accessibilityViolations.push(...await collectAccessibilityViolations(page, `${viewportName} Brief without colour`));
  179 |   expect(accessibilityViolations, `${viewportName} axe violations`).toEqual([]);
  180 | });
  181 | 
  182 | test('stage visual regression: full page, zoomed region, and compare mode', async ({ page }, testInfo) => {
```