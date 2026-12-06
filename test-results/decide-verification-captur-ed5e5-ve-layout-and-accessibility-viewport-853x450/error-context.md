# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: decide-verification.spec.ts >> captures all workflow screens and checks responsive layout and accessibility
- Location: e2e/decide-verification.spec.ts:85:1

# Error details

```
Error: 853x450 axe violations

expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 17

- Array []
+ Array [
+   "853x450 Paste: color-contrast (serious) — .md\\:inline-block: Element has insufficient color contrast of 2.43 (foreground color: #ff6f59, background color: #f7f1e3, font size: 12.0pt (16px), font weight: normal). Expected contrast ratio of 4.5:1 | .mt-2: Element has insufficient color contrast of 3.13 (foreground color: #778575, background color: #efe6d0, font size: 7.5pt (10px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Review: color-contrast (serious) — .bg-coral > span: Element has insufficient color contrast of 2.73 (foreground color: #ffffff, background color: #ff6f59, font size: 10.5pt (14px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Decide with Preview open: page-has-heading-one (moderate) — html: ",
+   "853x450 Decide with option previewing: color-contrast (serious) — .text-coralText: Element has insufficient color contrast of 4.35 (foreground color: #b8432f, background color: #efe6d0, font size: 15.0pt (20px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Decide with option previewing: page-has-heading-one (moderate) — html: ",
+   "853x450 Decide explaining: color-contrast (serious) — .text-coralText: Element has insufficient color contrast of 4.35 (foreground color: #b8432f, background color: #efe6d0, font size: 15.0pt (20px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Decide explaining: page-has-heading-one (moderate) — html: ",
+   "853x450 Decide with Site so far open: color-contrast (serious) — .text-coralText: Element has insufficient color contrast of 4.35 (foreground color: #b8432f, background color: #efe6d0, font size: 15.0pt (20px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Decide with Site so far open: page-has-heading-one (moderate) — html: ",
+   "853x450 Decide compare mode: color-contrast (serious) — .text-coralText: Element has insufficient color contrast of 4.35 (foreground color: #b8432f, background color: #efe6d0, font size: 15.0pt (20px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Decide compare mode: page-has-heading-one (moderate) — html: ",
+   "853x450 Decide with stage closed: color-contrast (serious) — .text-coralText: Element has insufficient color contrast of 4.35 (foreground color: #b8432f, background color: #efe6d0, font size: 15.0pt (20px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Decide with stage closed: page-has-heading-one (moderate) — html: ",
+   "853x450 Brief: color-contrast (serious) — .bg-coral > span: Element has insufficient color contrast of 2.73 (foreground color: #ffffff, background color: #ff6f59, font size: 9.0pt (12px), font weight: normal). Expected contrast ratio of 4.5:1 | .text-coralText.mb-1.font-hand: Element has insufficient color contrast of 4.35 (foreground color: #b8432f, background color: #efe6d0, font size: 13.5pt (18px), font weight: normal). Expected contrast ratio of 4.5:1",
+   "853x450 Brief without colour: color-contrast (serious) — .md\\:inline-block: Element has insufficient color contrast of 2.43 (foreground color: #ff6f59, background color: #f7f1e3, font size: 12.0pt (16px), font weight: normal). Expected contrast ratio of 4.5:1 | .bg-coral > span: Element has insufficient color contrast of 2.73 (foreground color: #ffffff, background color: #ff6f59, font size: 9.0pt (12px), font weight: normal). Expected contrast ratio of 4.5:1",
+ ]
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
          - button "3. Decide" [ref=e28] [cursor=pointer]:
            - generic [ref=e32]: "3."
            - generic [ref=e33]: Decide
          - button "4. Brief" [ref=e36]:
            - generic [ref=e41]: "4."
            - generic [ref=e42]: Brief
        - generic [ref=e43]:
          - generic [ref=e44]:
            - generic [ref=e45]: Verification
            - generic [ref=e46]: client
          - button "Start a new request" [ref=e47] [cursor=pointer]
          - button "Sign out" [ref=e51] [cursor=pointer]
    - main [ref=e56]:
      - generic [ref=e57]:
        - generic [ref=e59]:
          - generic [ref=e60]:
            - paragraph [ref=e61]: Step 4 — Editable Brief & Checklist
            - heading "Built strictly from confirmed facts." [level=1] [ref=e62]:
              - generic [ref=e63]:
                - generic [ref=e64]: Built
                - generic [ref=e65]: strictly
                - generic [ref=e66]: from
                - generic [ref=e67]: confirmed
                - generic [ref=e68]: facts.
            - paragraph [ref=e69]: Built strictly from confirmed facts and your own decisions—zero silent guesses.
          - button "Back to review" [ref=e73] [cursor=pointer]
        - generic [ref=e77]:
          - generic [ref=e78]:
            - generic [ref=e79]: "Copy open questions:"
            - button "Email" [ref=e80] [cursor=pointer]
            - button "Chat" [ref=e85] [cursor=pointer]
            - button "List" [ref=e89] [cursor=pointer]
          - generic [ref=e94]:
            - button "Copy link" [ref=e95]
            - button "Download .json" [ref=e100]
            - button "Copy brief" [ref=e105] [cursor=pointer]
            - button "Download .md" [ref=e110] [cursor=pointer]
        - generic [ref=e115]:
          - generic [ref=e116]:
            - generic [ref=e117]:
              - generic [ref=e118]:
                - generic [ref=e119]: Number of pages
                - generic [ref=e120]: To be confirmed
              - textbox "Number of pages" [ref=e131]: To be confirmed
            - generic [ref=e132]:
              - generic [ref=e133]:
                - generic [ref=e134]: Navigation menu
                - generic [ref=e135]: from your words
              - textbox "Navigation menu" [ref=e140]: a menu
            - generic [ref=e141]:
              - generic [ref=e142]:
                - generic [ref=e143]: Contact form
                - generic [ref=e144]: from your words
              - textbox "Contact form" [ref=e149]: a contact form
            - generic [ref=e150]:
              - generic [ref=e151]:
                - generic [ref=e152]: Timeline and deadline
                - generic [ref=e153]: To be confirmed
              - textbox "Timeline and deadline" [ref=e164]: To be confirmed
            - generic [ref=e165]:
              - generic [ref=e166]:
                - generic [ref=e167]: Who provides the text
                - generic [ref=e168]: To be confirmed
              - textbox "Who provides the text" [ref=e179]: To be confirmed
            - generic [ref=e180]:
              - generic [ref=e181]:
                - generic [ref=e182]: Who provides images and logo
                - generic [ref=e183]: To be confirmed
              - textbox "Who provides images and logo" [ref=e194]: To be confirmed
            - generic [ref=e195]:
              - generic [ref=e196]:
                - generic [ref=e197]: Budget range
                - generic [ref=e198]: To be confirmed
              - textbox "Budget range" [ref=e209]: To be confirmed
            - generic [ref=e210]:
              - generic [ref=e211]:
                - generic [ref=e212]: Visual style
                - generic [ref=e213]: To be confirmed
              - textbox "Visual style" [ref=e224]: To be confirmed
            - generic [ref=e225]:
              - generic [ref=e226]:
                - generic [ref=e227]: Domain and hosting
                - generic [ref=e228]: To be confirmed
              - textbox "Domain and hosting" [ref=e239]: To be confirmed
            - generic [ref=e240]:
              - generic [ref=e241]:
                - generic [ref=e242]: Content editing after launch
                - generic [ref=e243]: To be confirmed
              - textbox "Content editing after launch" [ref=e254]: To be confirmed
            - generic [ref=e255]:
              - generic [ref=e256]:
                - generic [ref=e257]: Online payments or shop
                - generic [ref=e258]: To be confirmed
              - textbox "Online payments or shop" [ref=e269]: To be confirmed
            - generic [ref=e270]:
              - generic [ref=e271]:
                - generic [ref=e272]: Languages
                - generic [ref=e273]: To be confirmed
              - textbox "Languages" [ref=e284]: To be confirmed
            - generic [ref=e285]:
              - generic [ref=e286]:
                - generic [ref=e287]: Mobile responsiveness
                - generic [ref=e288]: To be confirmed
              - textbox "Mobile responsiveness" [ref=e299]: To be confirmed
            - generic [ref=e300]:
              - generic [ref=e301]:
                - generic [ref=e302]: Revision rounds
                - generic [ref=e303]: To be confirmed
              - textbox "Revision rounds" [ref=e314]: To be confirmed
            - generic [ref=e315]:
              - generic [ref=e316]:
                - generic [ref=e317]: Blog or news section
                - generic [ref=e318]: To be confirmed
              - textbox "Blog or news section" [ref=e329]: To be confirmed
            - generic [ref=e330]:
              - generic [ref=e331]:
                - generic [ref=e332]: Search visibility (SEO)
                - generic [ref=e333]: To be confirmed
              - textbox "Search visibility (SEO)" [ref=e344]: To be confirmed
            - generic [ref=e345]:
              - generic [ref=e346]:
                - generic [ref=e347]: Integrations (maps, social, analytics)
                - generic [ref=e348]: To be confirmed
              - textbox "Integrations (maps, social, analytics)" [ref=e359]: To be confirmed
            - generic [ref=e360]:
              - generic [ref=e361]:
                - generic [ref=e362]: Maintenance after launch
                - generic [ref=e363]: To be confirmed
              - textbox "Maintenance after launch" [ref=e374]: To be confirmed
            - generic [ref=e375]:
              - generic [ref=e376]:
                - generic [ref=e377]: Homepage introduction
                - generic [ref=e378]: To be confirmed
              - textbox "Homepage introduction" [ref=e389]: To be confirmed
          - complementary [ref=e390]:
            - heading "Deliverables checklist" [level=2] [ref=e391]
            - paragraph [ref=e392]: Built only from confirmed items (2 of 19).
            - list [ref=e393]:
              - listitem [ref=e394]:
                - generic [ref=e398]: "Navigation menu: a menu"
              - listitem [ref=e399]:
                - generic [ref=e403]: "Contact form: a contact form"
            - generic [ref=e404]:
              - paragraph [ref=e405]: 17 items still open
              - button "Answer remaining questions" [ref=e406] [cursor=pointer]
        - region "Your site so far" [ref=e407]:
          - generic [ref=e408]:
            - generic [ref=e409]:
              - heading "Your site so far" [level=2] [ref=e410]
              - paragraph [ref=e411]: A status-only planning view, not a site mockup.
            - generic [ref=e412]:
              - button "Check without colour" [active] [pressed] [ref=e413]
              - button "List view" [ref=e414]
              - button "Download picture" [ref=e415]
          - paragraph [ref=e419]
          - generic "Site status thumbnail" [ref=e421]:
            - generic [ref=e422]:
              - generic [ref=e423]: Header and menu
              - generic [ref=e424]: Confirmed
            - generic [ref=e428]:
              - generic [ref=e429]: Pages
              - generic [ref=e430]: To be confirmed
            - generic [ref=e440]:
              - generic [ref=e441]: Contact form
              - generic [ref=e442]: Confirmed
            - generic [ref=e446]:
              - generic [ref=e447]: Blog
              - generic [ref=e448]: To be confirmed
            - generic [ref=e458]:
              - generic [ref=e459]: Shop
              - generic [ref=e460]: To be confirmed
            - generic [ref=e470]:
              - generic [ref=e471]: Deadline
              - generic [ref=e472]: Suggested, not yet confirmed
            - generic [ref=e475]:
              - generic [ref=e476]: Budget
              - generic [ref=e477]: To be confirmed
            - generic [ref=e487]:
              - generic [ref=e488]: Style
              - generic [ref=e489]: Suggested, not yet confirmed
        - region "Change requests" [ref=e493]:
          - heading "Change requests" [level=2] [ref=e494]
          - paragraph [ref=e495]: Extra requests stay visible; they are never silently added to the original brief.
          - generic [ref=e496]:
            - generic [ref=e497]:
              - text: Title
              - textbox "Title" [ref=e498]
            - generic [ref=e499]:
              - text: Maps to topic
              - combobox "Maps to topic" [ref=e500]:
                - option "No matching topic" [selected]
                - option "Number of pages"
                - option "Who provides the text"
                - option "Who provides images and logo"
                - option "Budget range"
                - option "Timeline and deadline"
                - option "Navigation menu"
                - option "Contact form"
                - option "Domain and hosting"
                - option "Content editing after launch"
                - option "Online payments or shop"
                - option "Languages"
                - option "Mobile responsiveness"
                - option "Revision rounds"
                - option "Homepage introduction"
                - option "Visual style"
                - option "Blog or news section"
                - option "Search visibility (SEO)"
                - option "Integrations (maps, social, analytics)"
                - option "Maintenance after launch"
            - generic [ref=e501]:
              - text: Description
              - textbox "Description" [ref=e502]
          - button "Add change request" [disabled] [ref=e503]
  - generic [ref=e507]:
    - generic [ref=e508]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - generic [ref=e510]:
      - button "Open Next.js Dev Tools" [ref=e511]
      - generic [ref=e515]:
        - generic [ref=e516]: Cache disabled
        - button "Collapse badge" [ref=e518]
  - alert [ref=e521]
```

# Test source

```ts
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
> 179 |   expect(accessibilityViolations, `${viewportName} axe violations`).toEqual([]);
      |                                                                     ^ Error: 853x450 axe violations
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
```