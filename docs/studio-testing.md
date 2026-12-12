# Rhea Studio Testing Guide

These test aids are enabled in development and preview, and in production only when `NEXT_PUBLIC_STUDIO_TEST=true`.

## 1. Sample Fixtures (`?sample=`)

Open the Studio with a built-in answer set without changing your real workspace answers:

- `/studio?sample=empty` — nothing answered (shows undecided cards)
- `/studio?sample=typical` — one scrolling page, simple navigation, basic contact form, Clean and minimal style
- `/studio?sample=full` — five pages, dropdown navigation, detailed contact form, blog with categories, full shop, user accounts, Bold and expressive style

## 2. Debug Panel (`?debug=1`)

Add `debug=1` to any Studio URL (for example `/studio?sample=typical&debug=1`):

- When closed, the **Debug** button adds zero extra work and never re-renders the canvas.
- Click **Debug** in the bottom-left corner to inspect:
  - Current step, selected section ID and type
  - Last 8 actions with timestamps
  - Document size in KB, history length, issue count
  - Each block's `data-render-count`
- Click **Copy report** and paste the clipboard text directly into a bug report (it includes user agent, viewport size, document hash, and recent actions).

## 3. Automated Self-Test (`/studio/selftest`)

Open `/studio/selftest` in your browser:

- Runs the scripted sequence through the real store and real DOM:
  - Applies all four looks and verifies `--d-primary` on the canvas root
  - Changes main colour, fonts, text size, and corners
  - Adds all Tier 1 sections, edits text, changes layout, moves up/down, duplicates, removes
  - Undoes back to the initial document hash and redoes
  - Adds, renames, and removes a page
  - Toggles Try it, saves (`savedAt` set), and resets to the loaded fixture
- Displays a summary line at the top (`ALL PASS` or `FAIL`) and a **Run again** button.
