# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: option-stage.spec.ts >> resizing during the zoom preserves the stage and its explainer
- Location: e2e/option-stage.spec.ts:126:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Close option stage' })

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
            - generic [ref=e45]: Chandan (Team Lead)
            - generic [ref=e46]: freelancer
          - button "New" [ref=e47] [cursor=pointer]
          - button "Sign out" [ref=e52] [cursor=pointer]
    - main [ref=e57]:
      - generic [ref=e59]:
        - paragraph [ref=e60]: Preview stage open
        - generic [ref=e62]:
          - generic "Question progress" [ref=e63]:
            - paragraph [ref=e64]: Question 1 of 19
          - generic "Question progress" [ref=e65]:
            - button "Jump to question 1, Number of pages. Current" [ref=e66]:
              - generic [ref=e68]: Current
            - button "Jump to question 2, Navigation menu. Not answered" [ref=e69]:
              - generic [ref=e71]: Not answered
            - button "Jump to question 3, Contact form. Not answered" [ref=e72]:
              - generic [ref=e74]: Not answered
            - button "Jump to question 4, Timeline and deadline. Not answered" [ref=e75]:
              - generic [ref=e77]: Not answered
            - button "Jump to question 5, Who provides the text. Not answered" [ref=e78]:
              - generic [ref=e80]: Not answered
            - button "Jump to question 6, Who provides images and logo. Not answered" [ref=e81]:
              - generic [ref=e83]: Not answered
            - button "Jump to question 7, Budget range. Not answered" [ref=e84]:
              - generic [ref=e86]: Not answered
            - button "Jump to question 8, Visual style. Not answered" [ref=e87]:
              - generic [ref=e89]: Not answered
            - button "Jump to question 9, Domain and hosting. Not answered" [ref=e90]:
              - generic [ref=e92]: Not answered
            - button "Jump to question 10, Content editing after launch. Not answered" [ref=e93]:
              - generic [ref=e95]: Not answered
            - button "Jump to question 11, Online payments or shop. Not answered" [ref=e96]:
              - generic [ref=e98]: Not answered
            - button "Jump to question 12, Languages. Not answered" [ref=e99]:
              - generic [ref=e101]: Not answered
            - button "Jump to question 13, Mobile responsiveness. Not answered" [ref=e102]:
              - generic [ref=e104]: Not answered
            - button "Jump to question 14, Revision rounds. Not answered" [ref=e105]:
              - generic [ref=e107]: Not answered
            - button "Jump to question 15, Homepage introduction. Not answered" [ref=e108]:
              - generic [ref=e110]: Not answered
            - button "Jump to question 16, Blog or news section. Not answered" [ref=e111]:
              - generic [ref=e113]: Not answered
            - button "Jump to question 17, Search visibility (SEO). Not answered" [ref=e114]:
              - generic [ref=e116]: Not answered
            - button "Jump to question 18, Integrations (maps, social, analytics). Not answered" [ref=e117]:
              - generic [ref=e119]: Not answered
            - button "Jump to question 19, Maintenance after launch. Not answered" [ref=e120]:
              - generic [ref=e122]: Not answered
          - generic [ref=e123]:
            - generic [ref=e124]:
              - generic [ref=e125]:
                - generic [ref=e126]: Number of pages
                - generic [ref=e127]: Missing
              - generic [ref=e138]: Blocks work most
            - heading "How many pages should the website have?" [level=2] [ref=e139]
            - paragraph [ref=e140]: "Why it matters: Every extra page needs its own layout, copy, and mobile check before launch."
            - generic [ref=e141]:
              - 'button "A Common choice One scrolling page Time: Draft estimate Work: A single long page with its sections arranged vertically. Cost: Not priced" [ref=e142] [cursor=pointer]':
                - generic [ref=e143]:
                  - generic [ref=e144]: A
                  - generic [ref=e145]: Common choice
                - paragraph [ref=e146]: One scrolling page
                - generic [ref=e147]:
                  - generic [ref=e152]:
                    - strong [ref=e153]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e157]:
                    - strong [ref=e158]: "Work:"
                    - text: A single long page with its sections arranged vertically.
                  - generic [ref=e165]:
                    - strong [ref=e166]: "Cost:"
                    - text: Not priced
              - 'button "B Five pages Time: Draft estimate Work: Five distinct pages, each with a place in the navigation. Cost: Not priced" [ref=e167] [cursor=pointer]':
                - generic [ref=e168]: B
                - paragraph [ref=e170]: Five pages
                - generic [ref=e171]:
                  - generic [ref=e176]:
                    - strong [ref=e177]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e181]:
                    - strong [ref=e182]: "Work:"
                    - text: Five distinct pages, each with a place in the navigation.
                  - generic [ref=e189]:
                    - strong [ref=e190]: "Cost:"
                    - text: Not priced
              - 'button "C Eight or more pages with sub-pages Time: Draft estimate Work: A deeper page structure with sub-pages grouped under main pages. Cost: Not priced" [ref=e191] [cursor=pointer]':
                - generic [ref=e192]: C
                - paragraph [ref=e194]: Eight or more pages with sub-pages
                - generic [ref=e195]:
                  - generic [ref=e200]:
                    - strong [ref=e201]: "Time:"
                    - text: Draft estimate
                  - generic [ref=e205]:
                    - strong [ref=e206]: "Work:"
                    - text: A deeper page structure with sub-pages grouped under main pages.
                  - generic [ref=e213]:
                    - strong [ref=e214]: "Cost:"
                    - text: Not priced
            - paragraph [ref=e215]: Rhea does not quote prices — cost lines are relative indications only, and the final price is agreed with the freelancer.
            - generic [ref=e216]:
              - generic [ref=e217]:
                - generic [ref=e218]: Write your own answer
                - textbox "Write your own answer" [ref=e219]:
                  - /placeholder: Or type your own answer…
                - button "Save custom" [disabled] [ref=e220] [cursor=pointer]
              - generic [ref=e221]:
                - generic [ref=e222]:
                  - button "Recommend for me" [ref=e223] [cursor=pointer]
                  - button "Decide later" [ref=e228] [cursor=pointer]
                - generic [ref=e232]:
                  - button "Back" [ref=e233] [cursor=pointer]
                  - button "View brief" [ref=e237] [cursor=pointer]
        - region "Option stage" [ref=e241]:
          - generic [ref=e242]:
            - generic [ref=e243]:
              - 'heading "Preview: Number of pages" [level=2] [ref=e244]'
              - group "Preview width" [ref=e245]:
                - button "30%" [ref=e246]
                - button "45%" [pressed] [ref=e247]
                - button "60%" [ref=e248]
              - button "Close preview stage" [ref=e249]
            - tablist "Preview panel" [ref=e253]:
              - tab "Preview" [selected] [ref=e254]
              - tab "Site so far" [ref=e255]
          - tabpanel "Preview" [ref=e257]:
            - generic [ref=e260]:
              - paragraph [ref=e261]: Try clicking
              - region "Page camera preview" [ref=e263]:
                - paragraph [ref=e264]: Typical layout, for orientation. This is not your site.
                - generic [ref=e266]:
                  - generic "Typical website page" [ref=e268]:
                    - generic [ref=e269]: Header
                    - generic [ref=e281]: Hero
                    - generic [ref=e288]: Content
                    - generic [ref=e304]: Form
                    - generic [ref=e311]: Footer
                  - generic "Live option example" [ref=e319]:
                    - generic [ref=e322]:
                      - paragraph [ref=e323]: Example names
                      - tablist "Example pages" [ref=e324]:
                        - tab "Page 1" [selected] [ref=e325]
                      - tabpanel "Page 1" [ref=e326]:
                        - paragraph [ref=e327]: Example page 1
                - button "Back to full page" [ref=e332]
                - paragraph [ref=e333]: This is how the website content is divided into pages.
            - button "Freelancer rate (demo)" [ref=e335]
          - separator "Resize preview stage" [ref=e336]
          - paragraph [ref=e337]: "Next topic: Number of pages options."
          - status [ref=e338]: 60 fps
  - generic [ref=e341]:
    - generic [ref=e342]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - button "Open Next.js Dev Tools" [ref=e345]
  - alert [ref=e349]
```

# Test source

```ts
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
  122 |   await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  123 |   await expect(page.getByText('To be confirmed').first()).toBeVisible();
  124 | });
  125 | 
  126 | test('resizing during the zoom preserves the stage and its explainer', async ({ page }) => {
  127 |   await enterDecision(page);
> 128 |   await page.getByRole('button', { name: 'Close option stage' }).click();
      |                                                                  ^ Error: locator.click: Test timeout of 30000ms exceeded.
  129 |   const stage = page.getByRole('region', { name: 'Option stage' });
  130 |   await page.getByRole('button', { name: /Jump to question 2: Navigation menu/ }).click();
  131 |   await expect(stage).toBeVisible();
  132 |   await page.setViewportSize({ width: 390, height: 844 });
  133 |   await page.setViewportSize({ width: 1280, height: 900 });
  134 |   await expect(stage).toBeVisible();
  135 |   await expect(page.getByText(/set of links that helps visitors/)).toBeVisible();
  136 | });
  137 | 
  138 | test('opens a legacy v1 share link', async ({ page }) => {
  139 |   const legacy = { v: 1, projectType: 'website', text: 'Build a website.', answers: [], briefEdits: {}, changeRequests: [] };
  140 |   const encoded = compressToEncodedURIComponent(JSON.stringify(legacy));
  141 |   await page.goto(`/b#d=${encoded}`);
  142 |   await expect(page.getByRole('heading', { name: 'Read-only project record' })).toBeVisible();
  143 |   await expect(page.getByText('To be confirmed').first()).toBeVisible();
  144 | });
  145 | 
  146 | test('opens the stage under 200ms before the intro zoom finishes', async ({ page }) => {
  147 |   await enterDecision(page);
  148 |   await page.getByRole('button', { name: 'Close option stage' }).click();
  149 |   const started = Date.now();
  150 |   await page.getByRole('button', { name: /Jump to question 2: Navigation menu/ }).click();
  151 |   const stage = page.getByRole('region', { name: 'Option stage' });
  152 |   await expect(stage).toBeVisible();
  153 |   expect(Date.now() - started).toBeLessThan(200);
  154 | });
  155 | 
  156 | test('mobile navigation and dropdown examples stay interactive inside the stage', async ({ page }) => {
  157 |   await enterDecision(page);
  158 |   await openTopic(page, /Header and menu/, /Option stage: Navigation menu/);
  159 |   await page.getByRole('button', { name: /Simple navigation/ }).click();
  160 |   await page.getByRole('button', { name: /Navigation with a dropdown/ }).click();
  161 |   const dropdownExample = page.getByRole('region', { name: 'Option B comparison' });
  162 |   await dropdownExample.getByRole('button', { name: 'Mobile' }).click();
  163 |   await dropdownExample.getByRole('button', { name: 'Open navigation links' }).click();
  164 |   const services = dropdownExample.getByRole('button', { name: /Services/ });
  165 |   await services.click();
  166 |   await expect(services).toHaveAttribute('aria-expanded', 'true');
  167 |   await expect(dropdownExample.getByRole('link', { name: 'Example subpage 1' })).toBeVisible();
  168 |   await page.keyboard.press('Escape');
  169 |   await expect(dropdownExample.getByRole('button', { name: 'Open navigation links' })).toHaveCount(0);
  170 | });
  171 | 
```