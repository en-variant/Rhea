# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: studio-visual-fixes.spec.ts >> Studio visual fixes, colour blend on hero, click-outside dropdowns, and zoom tour
- Location: e2e/studio-visual-fixes.spec.ts:5:1

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "linear-gradient"
Received string:    "none"
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e3]:
    - banner [ref=e4]:
      - generic [ref=e5]:
        - button "Back to questions" [ref=e6] [cursor=pointer]
        - generic [ref=e9]: Puzzle Board
      - navigation "Studio steps" [ref=e13]:
        - button "1. Look" [ref=e14] [cursor=pointer]
        - button "2. Pages" [ref=e15] [cursor=pointer]
        - button "3. Check and save" [ref=e16] [cursor=pointer]
      - generic [ref=e17]:
        - group "Screen size" [ref=e18]:
          - button "Desktop" [pressed] [ref=e19] [cursor=pointer]
          - button "Tablet" [ref=e22] [cursor=pointer]
          - button "Phone" [ref=e25] [cursor=pointer]
        - generic [ref=e28]:
          - button "Undo" [ref=e29] [cursor=pointer]
          - button "Redo" [disabled] [ref=e33] [cursor=pointer]
        - button "Help tour" [ref=e38] [cursor=pointer]
        - button "More actions" [ref=e43] [cursor=pointer]
    - generic [ref=e48]: Colour blend changed to Sunset.
    - main [ref=e53]:
      - generic [ref=e54]:
        - generic [ref=e55]:
          - generic [ref=e56]:
            - generic [ref=e57]:
              - heading "Choose a look" [level=2] [ref=e58]
              - button "Show all 12 looks" [ref=e59] [cursor=pointer]
            - generic [ref=e60]:
              - button "Warm and friendly Selected Earthy tones, soft corners, and gentle serif headings." [pressed] [ref=e61] [cursor=pointer]:
                - generic [aria-hidden] [ref=e62]:
                  - generic:
                    - generic:
                      - generic:
                        - generic: Your site name
                        - navigation:
                          - button: Home
                          - button: Menu
                          - button: About
                          - button: Contact
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - heading [level=1]: Cafe or restaurant, crafted with care
                            - paragraph: A short line about what you do
                            - generic:
                              - button: Get started
                          - generic: Image
                - generic [ref=e63]:
                  - generic [ref=e64]: Warm and friendly
                  - generic [ref=e65]: Selected
                - paragraph [ref=e68]: Earthy tones, soft corners, and gentle serif headings.
              - button "Botanical earth Natural forest greens and soft organic corners." [ref=e69] [cursor=pointer]:
                - generic [aria-hidden] [ref=e70]:
                  - generic:
                    - generic:
                      - generic:
                        - generic: Your site name
                        - navigation:
                          - button: Home
                          - button: Menu
                          - button: About
                          - button: Contact
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - heading [level=1]: Cafe or restaurant, crafted with care
                            - paragraph: A short line about what you do
                            - generic:
                              - button: Get started
                          - generic: Image
                - generic [ref=e71]: Botanical earth
                - paragraph [ref=e73]: Natural forest greens and soft organic corners.
              - button "Terracotta craft Warm artisan terracotta with friendly headings." [ref=e74] [cursor=pointer]:
                - generic [aria-hidden] [ref=e75]:
                  - generic:
                    - generic:
                      - generic:
                        - generic: Your site name
                        - navigation:
                          - button: Home
                          - button: Menu
                          - button: About
                          - button: Contact
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - heading [level=1]: Cafe or restaurant, crafted with care
                            - paragraph: A short line about what you do
                            - generic:
                              - button: Get started
                          - generic: Image
                - generic [ref=e76]: Terracotta craft
                - paragraph [ref=e78]: Warm artisan terracotta with friendly headings.
              - button "Clean and minimal Plenty of breathing room and crisp type." [ref=e79] [cursor=pointer]:
                - generic [aria-hidden] [ref=e80]:
                  - generic:
                    - generic:
                      - generic:
                        - generic: Your site name
                        - navigation:
                          - button: Home
                          - button: Menu
                          - button: About
                          - button: Contact
                    - generic:
                      - generic:
                        - generic:
                          - generic:
                            - heading [level=1]: Cafe or restaurant, crafted with care
                            - paragraph: A short line about what you do
                            - generic:
                              - button: Get started
                          - generic: Image
                - generic [ref=e81]: Clean and minimal
                - paragraph [ref=e83]: Plenty of breathing room and crisp type.
          - generic [ref=e84]:
            - heading "Make it yours" [level=2] [ref=e85]
            - generic [ref=e86]:
              - generic [ref=e87]:
                - generic [ref=e88]: Main colour
                - generic [ref=e89]: "#7C5C3B"
              - generic [ref=e90]:
                - 'button "Choose Forest and cream colour #1F4D3A" [ref=e91] [cursor=pointer]'
                - 'button "Choose Ocean colour #0B5FA5" [ref=e92] [cursor=pointer]'
                - 'button "Choose Sunset colour #C2410C" [ref=e93] [cursor=pointer]'
                - 'button "Choose Midnight colour #4F46E5" [ref=e94] [cursor=pointer]'
                - 'button "Choose Blush colour #BE185D" [ref=e95] [cursor=pointer]'
                - 'button "Choose Mono colour #111827" [ref=e96] [cursor=pointer]'
                - 'button "Choose Lavender colour #6D28D9" [ref=e97] [cursor=pointer]'
                - 'button "Choose Earth colour #7C5C3B" [ref=e98] [cursor=pointer]'
                - generic [ref=e99] [cursor=pointer]:
                  - generic [ref=e100]: Pick your own
                  - textbox "Pick your own main colour" [ref=e101]: "#7c5c3b"
              - button "Suggest a match" [ref=e103] [cursor=pointer]
              - paragraph [ref=e108]:
                - generic [ref=e112]: Easy to read
            - generic [ref=e113]:
              - generic [ref=e114]:
                - generic [ref=e115]: Fonts
                - generic [ref=e116]: Elegant
              - generic [ref=e117]:
                - button [pressed] [ref=e118] [cursor=pointer]:
                  - paragraph [ref=e119]: Elegant
                  - paragraph [ref=e120]: Fraunces + DM Sans
                - button [ref=e121] [cursor=pointer]:
                  - paragraph [ref=e122]: Modern
                  - paragraph [ref=e123]: Poppins + Inter
                - button [ref=e124] [cursor=pointer]:
                  - paragraph [ref=e125]: Classic
                  - paragraph [ref=e126]: Playfair Display + Source Sans 3
                - button [ref=e127] [cursor=pointer]:
                  - paragraph [ref=e128]: Techy
                  - paragraph [ref=e129]: Space Grotesk + Inter
              - generic [ref=e130]:
                - paragraph [ref=e131]: Your headline looks like this
                - paragraph [ref=e132]: And your body copy reads like this.
            - generic [ref=e133]:
              - generic [ref=e134]:
                - generic [ref=e135]: Text size
                - generic [ref=e136]: 17px
              - generic [ref=e137]:
                - button "Small" [ref=e138] [cursor=pointer]
                - button "Medium" [ref=e139] [cursor=pointer]
                - button "Large" [ref=e140] [cursor=pointer]
            - generic [ref=e141]:
              - generic [ref=e142]:
                - generic [ref=e143]: Corners
                - generic [ref=e144]: Round
              - generic [ref=e145]:
                - button "Sharp" [ref=e146] [cursor=pointer]
                - button "Soft" [ref=e147] [cursor=pointer]
                - button "Round" [pressed] [ref=e148] [cursor=pointer]
                - button "Pill" [ref=e149] [cursor=pointer]
          - generic [ref=e150]:
            - generic [ref=e151]:
              - generic [ref=e152]:
                - generic [ref=e153]: Add a colour blend
                - generic [ref=e154]: Applies across your opening area and main buttons
              - switch "Add a colour blend" [checked] [ref=e155] [cursor=pointer]
            - generic [ref=e157]:
              - button "Apply Forest dawn colour blend" [ref=e158] [cursor=pointer]
              - button "Apply Ocean colour blend" [ref=e159] [cursor=pointer]
              - button "Apply Sunset colour blend" [active] [pressed] [ref=e160] [cursor=pointer]
              - button "Apply Aurora colour blend" [ref=e161] [cursor=pointer]
              - button "Apply Blush colour blend" [ref=e162] [cursor=pointer]
              - button "Apply Soft cream colour blend" [ref=e163] [cursor=pointer]
            - button "More options" [ref=e164] [cursor=pointer]
          - 'button "Next: choose pages and sections" [ref=e167] [cursor=pointer]'
        - 'region "Page preview: Home" [ref=e173]':
          - generic [ref=e175]:
            - generic [ref=e176]: Your site name
            - navigation "Site navigation" [ref=e177]:
              - button "Home" [ref=e178] [cursor=pointer]
              - button "Menu" [ref=e179] [cursor=pointer]
              - button "About" [ref=e180] [cursor=pointer]
              - button "Contact" [ref=e181] [cursor=pointer]
          - generic [ref=e184]:
            - generic [ref=e185]:
              - heading "Cafe or restaurant, crafted with care" [level=1] [ref=e186]
              - paragraph [ref=e187]: A short line about what you do
              - button "Get started" [ref=e189] [cursor=pointer]
            - generic [ref=e190]: Image
          - generic [ref=e194]:
            - heading "Section heading" [level=2] [ref=e195]
            - generic [ref=e196]:
              - article [ref=e197]:
                - generic [ref=e198]: Image
                - heading "First highlight" [level=3] [ref=e201]
                - paragraph [ref=e202]: A short description.
              - article [ref=e203]:
                - generic [ref=e204]: Image
                - heading "Second highlight" [level=3] [ref=e207]
                - paragraph [ref=e208]: A short description.
              - article [ref=e209]:
                - generic [ref=e210]: Image
                - heading "Third highlight" [level=3] [ref=e213]
                - paragraph [ref=e214]: A short description.
          - generic [ref=e216]:
            - heading "Section heading" [level=2] [ref=e217]
            - generic [ref=e218]:
              - generic [ref=e219]: Image
              - generic [ref=e221]: Image
              - generic [ref=e223]: Image
              - generic [ref=e225]: Image
              - generic [ref=e227]: Image
              - generic [ref=e229]: Image
          - generic [ref=e231]: Your site name
    - status [ref=e235]:
      - generic [ref=e236]: You can reopen the tour from the ? menu.
      - button "Close notification" [ref=e237] [cursor=pointer]
  - generic [ref=e243]:
    - generic [ref=e244]: Drag to move the badge to another corner. To move it with a keyboard, open Preferences and choose Position.
    - button "Open Next.js Dev Tools" [ref=e247]
  - alert [ref=e251]: Questions done. Want to sketch how your site could look?
```

# Test source

```ts
  9   |   const guestRes = await page.request.post(`${BASE_URL}/api/auth/guest`, {
  10  |     headers: {
  11  |       Origin: BASE_URL,
  12  |       Referer: `${BASE_URL}/choose`,
  13  |     },
  14  |     data: { role: 'client' },
  15  |   });
  16  |   expect(guestRes.ok()).toBeTruthy();
  17  |   await page.goto(`${BASE_URL}/workspace`);
  18  |   await page
  19  |     .getByLabel('Client project request')
  20  |     .fill('We run a cosy cafe and want a menu and opening hours, no blog.');
  21  |   await page.getByRole('button', { name: 'Review my request' }).click();
  22  | 
  23  |   // 1. Puzzle Board is immediately identifiable in the top stepper
  24  |   const puzzleLink = page.getByRole('link', { name: /Puzzle Board/i });
  25  |   await expect(puzzleLink).toBeVisible();
  26  |   await puzzleLink.click();
  27  | 
  28  |   // 2. Design Gate -> choose "I am new to this" -> Start designing
  29  |   await expect(
  30  |     page.getByRole('heading', {
  31  |       name: /Questions done\. Want to sketch how your site could look\?/i,
  32  |     }),
  33  |   ).toBeVisible();
  34  |   await page.getByRole('button', { name: 'Start designing' }).click();
  35  | 
  36  |   // Wait for /studio to mount
  37  |   await expect(page.getByText('Puzzle Board').first()).toBeVisible();
  38  | 
  39  |   // 3. Spotlight tour launches cleanly and never overflows or places card off-screen
  40  |   const skipBtn = page.getByRole('button', { name: 'Skip tour' });
  41  |   await expect(skipBtn).toBeVisible();
  42  | 
  43  |   for (let i = 0; i < 6; i++) {
  44  |     const dialog = page.locator('[role="dialog"][aria-modal="true"]').first();
  45  |     await expect(dialog).toBeVisible();
  46  |     const box = await dialog.boundingBox();
  47  |     expect(box).not.toBeNull();
  48  |     if (box) {
  49  |       expect(box.x).toBeGreaterThanOrEqual(0);
  50  |       expect(box.y).toBeGreaterThanOrEqual(0);
  51  |       expect(box.x + box.width).toBeLessThanOrEqual(1442);
  52  |       expect(box.y + box.height).toBeLessThanOrEqual(902);
  53  |     }
  54  |     const overflow = await page.evaluate(
  55  |       () => document.documentElement.scrollWidth > window.innerWidth + 2,
  56  |     );
  57  |     expect(overflow).toBe(false);
  58  |     if (i === 1) {
  59  |       await page.screenshot({ path: '/tmp/studio-tour-desktop.png' });
  60  |     }
  61  |     await dialog.getByRole('button', { name: 'Next', exact: true }).click();
  62  |   }
  63  | 
  64  |   // Escape ends the tour
  65  |   await page.keyboard.press('Escape');
  66  |   await expect(skipBtn).not.toBeVisible();
  67  | 
  68  |   // Dismiss Plan step if currently on Step 0 to enter Step 1 Look
  69  |   const looksGoodBtn = page.getByRole('button', { name: 'Looks good, start' });
  70  |   if (await looksGoodBtn.isVisible()) {
  71  |     await looksGoodBtn.click();
  72  |   }
  73  |   await page.screenshot({ path: '/tmp/studio-step1-hero.png' });
  74  | 
  75  |   // 4. Dropdowns close when clicking outside on the page
  76  |   const helpBtn = page.getByRole('button', { name: 'Help tour' });
  77  |   await helpBtn.click();
  78  |   await expect(
  79  |     page.getByRole('menu', { name: 'Help and tutorial level' }),
  80  |   ).toBeVisible();
  81  |   await page.mouse.click(20, 300);
  82  |   await expect(
  83  |     page.getByRole('menu', { name: 'Help and tutorial level' }),
  84  |   ).not.toBeVisible();
  85  | 
  86  |   const moreBtn = page.getByRole('button', { name: 'More actions' });
  87  |   await moreBtn.click();
  88  |   await expect(page.getByRole('menu', { name: 'More actions' })).toBeVisible();
  89  |   await page.mouse.click(20, 300);
  90  |   await expect(
  91  |     page.getByRole('menu', { name: 'More actions' }),
  92  |   ).not.toBeVisible();
  93  | 
  94  |   // 5. "Add a colour blend" updates the Hero background gradient directly (not just extra buttons)
  95  |   const blendSwitch = page.getByRole('switch', { name: 'Add a colour blend' });
  96  |   await blendSwitch.scrollIntoViewIfNeeded();
  97  |   await blendSwitch.click();
  98  |   await expect(blendSwitch).toHaveAttribute('aria-checked', 'true');
  99  | 
  100 |   const sunsetBtn = page.getByRole('button', {
  101 |     name: /Apply Sunset colour blend/i,
  102 |   });
  103 |   await sunsetBtn.click();
  104 | 
  105 |   const heroBg = await page.evaluate(() => {
  106 |     const hero = document.querySelector('.studio-canvas .sc-hero');
  107 |     return hero ? getComputedStyle(hero).backgroundImage : '';
  108 |   });
> 109 |   expect(heroBg).toContain('linear-gradient');
      |                  ^ Error: expect(received).toContain(expected) // indexOf
  110 | 
  111 |   await page.screenshot({ path: '/tmp/studio-blend-hero.png' });
  112 | 
  113 |   // 6. Phone viewport check: open Quick tour and verify bottom sheet fits 390x844
  114 |   await page.setViewportSize({ width: 390, height: 844 });
  115 |   await page.getByRole('button', { name: 'Help tour' }).click();
  116 |   await page.getByRole('menuitem', { name: 'Quick tour' }).click();
  117 |   await expect(page.getByRole('button', { name: 'Skip tour' })).toBeVisible();
  118 |   const mobileOverflow = await page.evaluate(
  119 |     () => document.documentElement.scrollWidth > window.innerWidth + 2,
  120 |   );
  121 |   expect(mobileOverflow).toBe(false);
  122 |   await page.screenshot({ path: '/tmp/studio-tour-mobile.png' });
  123 | });
  124 | 
```