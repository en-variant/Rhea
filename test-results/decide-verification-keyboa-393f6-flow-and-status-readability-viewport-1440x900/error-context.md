# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: decide-verification.spec.ts >> keyboard-only flow and status readability
- Location: e2e/decide-verification.spec.ts:207:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.focus: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('.decide-question-panel button[aria-pressed]').first()
    - locator resolved to <button type="button" aria-pressed="false" class="text-left rounded-2xl border-2 p-5 focus-visible:outline-2 focus-visible:outline-forest cursor-pointer border-forest/15 bg-cream hover:border-forest hover:shadow-sm">…</button>

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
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
                - button "45%" [pressed] [ref=e241]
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
                  - paragraph [ref=e319]: Laying out the example…
                - button "Skip intro" [ref=e321]
            - button "Freelancer rate (demo)" [ref=e323]
          - separator "Resize preview stage" [ref=e324]
          - paragraph [ref=e325]: "Next topic: Number of pages options."
          - status [ref=e326]: … fps
  - generic [ref=e329]:
    - generic [ref=e330]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e332]:
      - button "Open Next.js Dev Tools" [ref=e333]
      - status [ref=e337]:
        - generic [ref=e340]:
          - text: Compiling
          - generic [ref=e341]:
            - generic [ref=e342]: .
            - generic [ref=e343]: .
            - generic [ref=e344]: .
  - alert [ref=e345]
```

# Test source

```ts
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
  183 |   test.skip(testInfo.project.name !== 'viewport-1280x720', 'Visual baselines use the 1280x720 viewport.');
  184 |   await enterPaste(page);
  185 |   await page.getByRole('button', { name: 'Review my request' }).click();
  186 |   await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  187 |   const stage = await ensureStageOpen(page);
  188 |   const skipIntro = page.getByRole('button', { name: 'Skip intro' });
  189 |   if (await skipIntro.isVisible()) await skipIntro.click();
  190 |   await expect(page.locator('[data-camera-phase="live"]')).toBeVisible();
  191 |   await page.getByRole('button', { name: 'Back to full page' }).click();
  192 |   await expect(page.locator('[data-camera-phase="overview"]')).toBeVisible();
  193 |   await expect(stage).toHaveScreenshot('stage-full-page.png', { maxDiffPixelRatio: 0.02 });
  194 | 
  195 |   await page.getByRole('button', { name: 'Skip intro' }).click();
  196 |   await expect(page.locator('[data-camera-phase="live"]')).toBeVisible();
  197 |   await expect(stage).toHaveScreenshot('stage-zoomed-region.png', { maxDiffPixelRatio: 0.02 });
  198 | 
  199 |   const optionCards = page.locator('.decide-question-panel button[aria-pressed]');
  200 |   await optionCards.nth(0).click();
  201 |   await optionCards.nth(1).click();
  202 |   await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  203 |   await expect(stage.getByRole('region', { name: 'Option A comparison' })).toBeVisible();
  204 |   await expect(stage).toHaveScreenshot('stage-compare-mode.png', { maxDiffPixelRatio: 0.02 });
  205 | });
  206 | 
  207 | test('keyboard-only flow and status readability', async ({ page }, testInfo) => {
  208 |   test.skip(testInfo.project.name !== 'viewport-1440x900', 'Keyboard-only flow runs at 1440x900.');
  209 |   await enterPaste(page);
  210 | 
  211 |   const request = page.getByLabel('Client project request');
  212 |   await request.focus();
  213 |   await page.keyboard.insertText('Build a website for my bakery.');
  214 |   const review = page.getByRole('button', { name: 'Review my request' });
  215 |   await review.focus();
  216 |   await page.keyboard.press('Enter');
  217 | 
  218 |   const ask = page.getByRole('button', { name: 'Ask me the right questions' });
  219 |   await ask.focus();
  220 |   await page.keyboard.press('Enter');
  221 |   const option = page.locator('.decide-question-panel button[aria-pressed]').first();
> 222 |   await option.focus();
      |                ^ Error: locator.focus: Test timeout of 30000ms exceeded.
  223 |   await page.keyboard.press('Enter');
  224 | 
  225 |   const choose = page.getByRole('button', { name: 'Choose this' }).first();
  226 |   await expect(choose).toBeVisible();
  227 |   await choose.focus();
  228 |   await page.keyboard.press('Enter');
  229 |   const viewBrief = page.getByRole('button', { name: 'View brief' });
  230 |   await viewBrief.focus();
  231 |   await page.keyboard.press('Enter');
  232 | 
  233 |   const colourToggle = page.getByRole('button', { name: 'Check without colour' });
  234 |   await colourToggle.focus();
  235 |   await page.keyboard.press('Enter');
  236 |   await expect(colourToggle).toHaveAttribute('aria-pressed', 'true');
  237 |   await expect(page.getByText('To be confirmed').first()).toBeVisible();
  238 |   const violations = await collectAccessibilityViolations(page, 'Keyboard-only Brief without colour');
  239 |   test.info().annotations.push({
  240 |     type: 'axe',
  241 |     description: violations.join(', ') || 'No violations',
  242 |   });
  243 | });
  244 | 
  245 | async function recordGoldenPath(browser: Browser, testInfo: TestInfo, width: number, height: number) {
  246 |   const viewportName = `${width}x${height}`;
  247 |   await mkdir(videosDir, { recursive: true });
  248 |   const context = await browser.newContext({
  249 |     viewport: { width, height },
  250 |     recordVideo: { dir: testInfo.outputPath(`golden-path-${viewportName}`), size: { width, height } },
  251 |   });
  252 |   const page = await context.newPage();
  253 |   await enterPaste(page);
  254 |   await waitForMotion(page, 2_000);
  255 |   await page.getByRole('button', { name: 'Review my request' }).click();
  256 |   await waitForMotion(page, 2_000);
  257 |   await page.getByRole('button', { name: 'Ask me the right questions' }).click();
  258 |   const stage = await ensureStageOpen(page);
  259 |   await waitForMotion(page, 2_000);
  260 | 
  261 |   const skipIntro = page.getByRole('button', { name: 'Skip intro' });
  262 |   if (await skipIntro.isVisible()) await skipIntro.click();
  263 |   await waitForMotion(page, 4_000);
  264 | 
  265 |   const optionCards = page.locator('.decide-question-panel button[aria-pressed]');
  266 |   await optionCards.nth(0).click();
  267 |   await waitForMotion(page, 2_000);
  268 |   await optionCards.nth(1).click();
  269 |   await expect(stage).toHaveAttribute('data-stage-mode', 'comparing');
  270 |   await waitForMotion(page, 4_000);
  271 | 
  272 |   await optionCards.nth(0).click();
  273 |   const choose = page.getByRole('button', { name: 'Choose this' }).first();
  274 |   await expect(choose).toBeVisible();
  275 |   await choose.click();
  276 |   await waitForMotion(page, 4_000);
  277 | 
  278 |   await page.getByRole('button', { name: /Jump to question \d+, Who provides the text/ }).click();
  279 |   await waitForMotion(page, 4_000);
  280 |   await page.getByRole('tab', { name: 'Site so far' }).click();
  281 |   await waitForMotion(page, 3_000);
  282 |   await page.getByRole('tab', { name: 'Preview' }).click();
  283 |   await waitForMotion(page, 3_000);
  284 | 
  285 |   if (width >= 1100) {
  286 |     const separator = page.getByRole('separator', { name: 'Resize preview stage' });
  287 |     const box = await separator.boundingBox();
  288 |     await page.mouse.move(box!.x + 5, box!.y + 60);
  289 |     await page.mouse.down();
  290 |     await page.mouse.move(box!.x - 90, box!.y + 60, { steps: 8 });
  291 |     await page.mouse.up();
  292 |     await waitForMotion(page, 3_000);
  293 |     const wider = await separator.boundingBox();
  294 |     await page.mouse.move(wider!.x + 5, wider!.y + 60);
  295 |     await page.mouse.down();
  296 |     await page.mouse.move(wider!.x + 90, wider!.y + 60, { steps: 8 });
  297 |     await page.mouse.up();
  298 |     await waitForMotion(page, 3_000);
  299 |   }
  300 | 
  301 |   await page.getByRole('button', { name: 'Close preview stage' }).click();
  302 |   await waitForMotion(page, 3_000);
  303 |   await page.getByRole('button', { name: 'Reopen preview stage' }).click();
  304 |   await waitForMotion(page, 4_000);
  305 |   await page.getByRole('button', { name: 'Close preview stage' }).click();
  306 |   await waitForMotion(page, 2_000);
  307 |   await page.getByRole('button', { name: 'View brief' }).click();
  308 |   await waitForMotion(page, 4_000);
  309 |   await page.waitForTimeout(20_000);
  310 | 
  311 |   const video = page.video();
  312 |   await context.close();
  313 |   expect(video).not.toBeNull();
  314 |   await video!.saveAs(path.join(videosDir, `golden-path-${viewportName}.webm`));
  315 | }
  316 | 
  317 | test('records the 853x450 golden-path screencast', async ({ browser }, testInfo) => {
  318 |   test.skip(testInfo.project.name !== 'viewport-853x450', 'Recording is generated by the 853x450 viewport project.');
  319 |   test.setTimeout(150_000);
  320 |   await recordGoldenPath(browser, testInfo, 853, 450);
  321 | });
  322 | 
```