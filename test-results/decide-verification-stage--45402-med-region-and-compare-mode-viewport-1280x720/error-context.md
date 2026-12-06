# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: decide-verification.spec.ts >> stage visual regression: full page, zoomed region, and compare mode
- Location: e2e/decide-verification.spec.ts:182:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Review my request' })
    - locator resolved to <button type="button" class="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream shadow-sm hover:bg-forestDeep transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer">…</button>
  - attempting click action
    - waiting for element to be visible, enabled and stable
    - element is visible, enabled and stable
    - scrolling into view if needed
    - done scrolling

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
          - button "1. Paste" [ref=e13]:
            - generic [ref=e16]: "1."
            - generic [ref=e17]: Paste
          - button "2. Review" [disabled] [ref=e20]:
            - generic [ref=e24]: "2."
            - generic [ref=e25]: Review
          - button "3. Decide" [disabled] [ref=e28]:
            - generic [ref=e32]: "3."
            - generic [ref=e33]: Decide
          - button "4. Brief" [disabled] [ref=e36]:
            - generic [ref=e41]: "4."
            - generic [ref=e42]: Brief
        - generic [ref=e43]:
          - generic [ref=e44]:
            - generic [ref=e45]: Verification
            - generic [ref=e46]: client
          - button "Sign out" [ref=e47] [cursor=pointer]
    - main [ref=e52]:
      - generic [ref=e53]:
        - generic [ref=e55]:
          - paragraph [ref=e56]: Step 1 — Paste the raw request
          - heading "Receipts for every requirement." [level=1] [ref=e57]:
            - generic [ref=e58]:
              - generic [ref=e59]: Receipts
              - generic [ref=e60]: for
              - generic [ref=e61]: every
              - generic [ref=e62]: requirement.
          - paragraph [ref=e63]: Paste the client message just as it arrived—typos, shorthand, and all.
        - generic [ref=e64]:
          - generic [ref=e65]:
            - generic [ref=e66]: Project type
            - radiogroup "Project type" [ref=e67]:
              - radio "Website" [checked] [ref=e68] [cursor=pointer]
              - radio "Logo and branding" [ref=e73] [cursor=pointer]
          - generic [ref=e81]: Client project request
          - textbox "Client project request" [ref=e82]:
            - /placeholder: Nothing pasted yet—drop in an email, chat snippet, or try one of the samples below.
            - text: Build a modern website quickly. It should have a menu and a contact form.
          - paragraph [ref=e83]: 73 / 8,000 characters
          - generic [ref=e84]:
            - generic [ref=e85]: "Try a sample:"
            - button "Vague request" [active] [ref=e90] [cursor=pointer]
            - button "Fairly clear website" [ref=e91] [cursor=pointer]
            - button "With negations ('no blog')" [ref=e92] [cursor=pointer]
          - generic [ref=e93]:
            - paragraph [ref=e94]: Every Confirmed or Unclear badge cites an exact phrase—never guessed.
            - button "Review my request" [ref=e95] [cursor=pointer]
  - generic [ref=e101]:
    - generic [ref=e102]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e104]:
      - button "Open Next.js Dev Tools" [ref=e105]
      - status [ref=e109]:
        - generic [ref=e112]:
          - text: Compiling
          - generic [ref=e113]:
            - generic [ref=e114]: .
            - generic [ref=e115]: .
            - generic [ref=e116]: .
  - alert [ref=e117]
```

# Test source

```ts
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
  183 |   test.skip(testInfo.project.name !== 'viewport-1280x720', 'Visual baselines use the 1280x720 viewport.');
  184 |   await enterPaste(page);
> 185 |   await page.getByRole('button', { name: 'Review my request' }).click();
      |                                                                 ^ Error: locator.click: Test timeout of 30000ms exceeded.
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
  222 |   await option.focus();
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
```