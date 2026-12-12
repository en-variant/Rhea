RHEA STUDIO SPEC 3: GUIDED EXPERIENCE
This file overrides Spec 2 sections B, C, D, F and I wherever they conflict. Spec 1, lib/studio/*, the store, history, blocks, exports and every performance rule in Spec 2 section P stay as they are. Read Specs 1, 2 and 3 completely first. Anything not written here or in the other specs is not allowed. If unclear, stop and ask.

1. GOAL AND ACCEPTANCE TEST
A first-time client with no explanation must be able to do all of these in under 3 minutes without opening Advanced settings: pick a look; change the main colour; edit the main headline; add a section; undo it; save. Every step shows exactly one primary action. All visible words are plain (section 12).

2. WHAT IS REMOVED FROM THE DEFAULT UI, AND WHAT STAYS
Removed from the default UI: left shelf; bottom Issues strip; Edit and Preview switch; the always-visible right inspector with its tabs; panel collapse buttons; 'Reset to my answers' as a top-level button.
Kept but hidden: every Design control (Spec 2 F.3), moved into the Advanced settings drawer (section 10).
Replaced by: the three steps, section cards, the section picker, the coach line, the tour (sections 3 to 8).

3. THE THREE STEPS (the step is UI state only and never changes the DesignDoc)
A step indicator in the top bar shows 'Look', 'Pages', 'Check and save'. Each is a button; the current one has aria-current. The step is remembered while the Studio is open. Each step has one primary button at the bottom right: 'Next: choose pages and sections' (step 1), 'Next: check and save' (step 2), 'Save my design' (step 3).

3.1 STEP 1: LOOK
Layout: left column 40 percent (minimum 360px) with the controls; right 60 percent shows the canvas with the client's real first page in Preview mode (header, hero and whatever follows), read-only.
A. 'Choose a look': four cards. Each card has a name, a one-line description and a small static preview (about 280 x 140px) of THEIR page's header and hero drawn with that look's own CSS variables on the card's own root. Clicking a card applies the complete token set of that look at once (200 ms colour cross-fade on the canvas root only), sets every touched flag to true, and writes the coach message 'Look changed to <name>. You can undo with the arrow at the top.' The selected card shows a forest ring, a check icon and the word 'Selected'. Hover lifts the card by 2px only. The previews are static, rendered after first paint, and never re-render when the canvas changes.
The four looks (exact values; names of palettes and options come from Spec 1):
  1. Clean and minimal: the Clean and minimal starting point in Spec 1 section 5.4.
  2. Bold and expressive: the Bold and expressive starting point in Spec 1 section 5.4.
  3. Warm and friendly: palette Earth; gradient disabled; radius 16; borderWidth 1; shadow soft; density airy; headingFont fraunces; bodyFont dmSans; headingWeight 600; scaleRatio 1.25; baseSize 17; lineHeight 1.6; headingTracking normal; buttons soft md not uppercase hover lift; inputs filled md; layout plain header, not sticky, maxWidth 1120, footerColumns 2.
  4. Calm and professional: palette Ocean; gradient disabled; radius 8; borderWidth 1; shadow soft; density normal; headingFont poppins; bodyFont inter; headingWeight 600; scaleRatio 1.2; baseSize 16; lineHeight 1.5; headingTracking normal; buttons solid md not uppercase hover darken; inputs outlined md; layout solid header, sticky, maxWidth 1120, footerColumns 2.
  If the visual style question was answered, preselect the matching look (Clean or Bold) and show the note 'Suggested from your answer.' Nothing is selected until the client clicks (or the seeded values stay as the starting point).
B. 'Make it yours': exactly four controls, each with a plain label and the current value shown in words:
  1. Main colour: 8 swatches (the primary colour of each palette) plus 'Pick your own' (native colour input). It changes colors.primary only. Below it, show 'Easy to read' with a check icon, or 'Button text may be hard to read' with a warning icon and a 'Fix for me' button that previews the suggested colour and applies it only on click.
  2. Fonts: four pairings as buttons showing only the pairing name and its two font names, never rendered in those fonts: Elegant (fraunces + dmSans), Modern (poppins + inter), Classic (playfair + sourceSans3), Techy (spaceGrotesk + inter). Only the selected pairing shows a specimen line in its own fonts.
  3. Text size: Small, Medium, Large (baseSize 15, 16, 18).
  4. Corners: Sharp, Soft, Round, Pill (radius 0, 8, 16, 999).
C. A quiet row 'Add a colour blend' with a toggle; when on, six small swatches (the gradient presets) apply to the hero and primary buttons. Off by default.
D. A text link 'More options' opens Advanced settings (section 10).

3.2 STEP 2: PAGES
Layout: the canvas uses the full width. Above it: the page tabs (simple tab buttons; '+ Add page' at the end, disabled at 8 with the text 'Page limit reached'; the active tab shows a small 'Rename' text button, and 'Remove page' lives in the active tab's ... menu with confirmation). At the top right of the canvas: the 'Try it' button (section 3.3).
Sections:
  - Hover or keyboard focus on a section shows a light outline and a small 'Edit' pill at its top right. Click, Enter or the pill opens the SECTION CARD for that section and selects it (forest outline plus a label chip with the section's friendly name).
  - Between sections, on hover or focus, a thin line with the button '+ Add a section here' appears. There is also one permanent button '+ Add a section' under the last section above the footer. On touch devices both are always visible.
  - Sockets render as a friendly dashed card: 'You have not decided on <topic> yet.' with the buttons 'Add <piece name>' and 'Skip for now'. Skip hides it for this session; it returns as an item in step 3.
SECTION CARD (a floating card anchored beside the section: to its right when there is room, otherwise to its left; a bottom sheet under 900px). It is a non-modal dialog: focus moves to its heading, Escape or 'Done' closes it and returns focus to the section. Contents, in this order:
  1. Title: the section's friendly name (section 11) and its one-line description.
  2. 'Edit text': the first four text fields of the block (catalogue order) with character counters.
  3. 'Layout': the block's variants as small labelled thumbnails with plain names (section 11).
  4. Buttons with words: 'Move up', 'Move down', 'Remove' (Undo toast).
  5. An expander 'More options' containing the remaining props, 'Duplicate', background and spacing.
  6. For header and footer sections only: a checkbox 'Apply to all pages' (default on). When on, edits to text and variant are written to the header or footer of every page in one store action (applyToAllPages, one history entry).
SECTION PICKER: a dialog with large cards grouped as Top of page, Content, Forms, Shop, Bottom of page. Each card has the friendly name, a one-line purpose and a small thumbnail built from a few CSS boxes. Choosing a card inserts the section at the chosen position (after the selected section, before the footer, or at the clicked gap), closes the dialog, scrolls to the new section, gives it one 600 ms outline pulse, opens its Section card, and sets the coach message 'Added <name>. Change its text in the card.' Pieces at their maximum are disabled with the reason as text.

3.3 'TRY IT' (replaces the Edit and Preview switch)
A button 'Try it' in step 2 turns on interactive Preview mode (Spec 2 E.3) and shows the banner 'You are trying your site. Click around. Nothing is sent or saved.' The button then reads 'Back to editing'. Step 3 shows the same preview with page tabs and no editing.

3.4 STEP 3: CHECK AND SAVE
Left: 'Your design in plain words', a list of rows, each with a 'Change' link that jumps to step 1 or 2: Look, Main colour (swatch and hex), Fonts, Text size, Corners, Colour blend (On or Off), Pages (names), Sections (count per page). Right: the full-page preview with page tabs.
'Things to look at': at most 5 items, each with an icon, a plain sentence and one or two buttons:
  - Hard-to-read colours: 'Some text may be hard to read on your buttons.' [Fix for me]
  - Unfilled sockets: 'You have not decided on a contact form.' [Add one] [Skip]
  - Differences from answers: 'Your layout does not match your answer about the blog.' [Open the question] [Ignore]
  - Text limits or tiny text, if any.
  If there are none: 'Nothing to fix. Looks good.' with a check icon.
'Download' (secondary, collapsed): design.json, tokens.css, design-summary.md, picture.
Primary button 'Save my design': saves, shows the toast 'Design saved to your brief.' and then the buttons 'Back to questions' and 'View brief'.

4. TOP BAR (the complete list; nothing else)
Back link; step indicator; device icons (Desktop, Tablet, Phone; each with an aria-label and a tooltip with its name); Undo and Redo icon buttons (aria-label and tooltip); a '?' Help button; a '...' menu containing 'Start over from my answers', 'Advanced settings' and 'Download files'. 'Save my design' appears only in step 3.

5. COACH LINE
A 40px strip under the top bar, always visible, with one sentence. Default text per step: 'Step 1 of 3. Pick a look, then make it yours.' / 'Step 2 of 3. Click any section to change it.' / 'Step 3 of 3. Check everything, then save.' After an action it shows a confirmation sentence for 4 seconds (for example 'Hero text updated. Use the undo arrow to go back.') and then returns to the default. It is an aria-live polite region. Every string lives in lib/studio/copy.ts.

6. FIRST-TIME TOUR
Three stops with a spotlight on the target and a tooltip card with Back, Next and Skip. Stop 1 (the look cards): 'We prepared this page from your answers. Pick a look to begin.' Stop 2 (a section in step 2, shown when the client first reaches it): 'Click any section to change it.' Stop 3 (the Save button in step 3): 'When you are happy, save. Your designer will see it.' It is a modal dialog with a focus trap and Escape to close. 'Do not show again' is stored in localStorage key rhea-studio-tour-v1. The '?' button reopens it. No tour library; write it in under 150 lines.

7. FEEDBACK RULES
Every change appears on the canvas within one frame. Every structural change (add, remove, move, duplicate, apply look) also updates the coach line and shows an Undo toast. Hover tooltips are never the only explanation: every control has a visible word.

8. STATE
Add a ui slice to the Studio store, not persisted except the tour flag: step, coachMessage, trying (boolean), openSectionId, pickerOpen, advancedOpen. Changing the step or opening cards never changes the DesignDoc and adds no history entries. New store actions: applyLook(lookId), applyMainColour(hex), applyFontPair(pairId), applyTextSize(size), applyCorners(corners), applyBlend(presetId or null), applyToAllPages(blockType, propsPatch). Each is one history entry and sets the matching touched flags.

9. ACCESSIBILITY
The step indicator is a nav with aria-current. The Section card is a non-modal dialog (focus moves in, Escape returns focus to the section). The tour and the picker are modal dialogs with focus traps. Every action is a real button with a word. Keyboard on the canvas stays as in Spec 2 G (Enter opens the Section card, arrows move between sections, Alt plus arrows reorder). Respect prefers-reduced-motion.

10. ADVANCED SETTINGS DRAWER
The whole Design tab from Spec 2 F.3, unchanged, inside a drawer 420px wide from the right titled 'Advanced settings' with the sentence 'Most people do not need this.' It is not mounted until opened. Opening it never changes the step.

11. FRIENDLY NAMES AND DESCRIPTIONS (shown in the UI instead of type names)
header: 'Top menu' (Visitors use it to move around your site.) Layouts: Simple; Centered; With a button.
hero: 'Big opening area' (The first thing visitors see.) Layouts: Text only; Centered; Image on the right; Image on the left.
text: 'Text section' (A heading and a paragraph.) Layouts: One column; Two columns.
features: 'Highlights' (A few points you want people to notice.) Layouts: Cards; List; Numbered.
contactForm: 'Contact form' (Visitors write to you here.) Layouts: Basic; Detailed.
loginForm: 'Sign-in form' (Visitors sign in here.) Layouts: Card; Split.
registerForm: 'Sign-up form'; newsletter: 'Email sign-up'; ctaBanner: 'Call-to-action banner'; gallery: 'Picture gallery'; blogList: 'Blog posts'; shopGrid: 'Shop'; footer: 'Bottom of page'.
Each friendly name and description lives in lib/studio/copy.ts next to the block catalogue key.

12. WORDING RULES (default UI)
Never show these words outside Advanced settings: token, scale ratio, tracking, density, gradient stops, radius, socket, variant, props. Use instead: heading size steps (Advanced only), tight headings (Advanced only), Spacing (Compact, Comfortable, Roomy), Corners, Colour blend, 'Not decided yet', Layout, 'Keep the menu at the top while scrolling', 'Easy to read'.

13. PERFORMANCE
The four look previews render lazily after first paint, only the first page's header and hero, and never re-render on canvas edits. The Section card, the picker, the tour and the Advanced drawer are separate lazy chunks mounted only when opened. No new packages. Spec 2 section P budgets still apply and are re-measured in Prompt 6.

14. TEST AIDS (enabled in development and Preview; in production only when NEXT_PUBLIC_STUDIO_TEST is true)
14.1 Sample data: lib/studio/fixtures.ts exports three answer sets. 'empty' (nothing answered); 'typical' (pages one scrolling page, navigation simple, contact form basic, style Clean and minimal); 'full' (pages five, navigation dropdown, contact form detailed, blog categories, shop full, accounts yes, style Bold and expressive). /studio?sample=empty, typical or full opens the Studio with that fixture without touching the real answers (read from a separate in-memory source).
14.2 Debug panel: /studio?debug=1 shows a small collapsible panel bottom left with the step, the selected section id and type, the last 8 actions with times, document size in KB, history length, issue count and each block's render count, plus a 'Copy report' button that copies a plain-text report (user agent, viewport, document hash, last actions) for bug reports.
14.3 Self-test page: /studio/selftest runs a scripted sequence through the real store and the real DOM and prints PASS or FAIL with a reason per step: apply each look (assert the --d-primary variable equals the expected colour), change main colour, fonts, text size and corners, add each Tier 1 section, edit text, change layout, move up and down, duplicate, remove, undo until the initial document hash returns, redo, add and rename and remove a page, toggle Try it, save (assert savedAt).
14.4 Complexity limit: a Playwright test counts the visible buttons, links and inputs in each step with Advanced settings closed and fails above these limits: step 1 at most 30, step 2 at most 35, step 3 at most 30. Raise a limit only on purpose.