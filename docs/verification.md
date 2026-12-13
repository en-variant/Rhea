# Rhea Verification Log

| Date | Check | Result | Reviewer |
| :--- | :--- | :--- | :--- |
| 2026-12-05 | Labelled eval: 30 requests, 152 topic checks | 152/152 matched; 0 wrongly confirmed | Chandan |
| 2026-12-05 | Vitest unit/property suite | 21 tests passed | Chandan |
| 2026-12-05 | TypeScript strict type-check | Passed | Chandan |
| 2026-12-05 | ESLint | Passed | Chandan |
| 2026-12-05 | Share state round trip | Passed in Vitest | Chandan |
| 2026-12-05 | Board and change-request pure logic | Passed in Vitest | Chandan |
| 2026-12-05 | Delivery navigation/contact/mobile helpers | Implemented and covered; browser fixture run pending | Chandan |
| 2026-12-06 | Option-stage data validation | `npm run data:check` passes | Copilot |
| 2026-12-06 | Option-stage unit and invariant suite | 124 Vitest tests passed | Copilot |
| 2026-12-06 | Option-stage accessibility modes | Axe checks passed in Vitest | Copilot |
| 2026-12-06 | TypeScript and ESLint | Passed; unused navigation helper removed | Copilot |
| 2026-12-06 | Labelled eval | 174/174 topic checks matched; wronglyConfirmed=0 | Copilot |

## Remaining manual checks

- Fresh-browser share-link open and corrupt-hash error state.
- Sandboxed malicious fixture with network navigation blocked.
- Print preview for the shared final record.

## Decide responsive verification (2026-12-06)

The viewport-specific Playwright projects cover 1440 x 900, 1280 x 720, 1024 x 768, 853 x 450, 768 x 1024, and 390 x 844. The evidence test captures full-page images of Paste, Review, Decide with the stage open, Decide with the stage closed, and Brief under `e2e/screenshots/<width>x<height>/`.

The automated checks include horizontal overflow, question-heading visibility at the top of the question scroller, stage height against its workspace, no option-card overlap at widths of at least 1100 CSS pixels, and the Preview edge tab after closing. Axe checks run on Paste, Review, Decide previewing/explaining/comparing modes, Decide Site so far, Decide closed, Brief, and Brief with Check without colour enabled. A keyboard-only flow checks that the Brief is reachable and the Check without colour toggle preserves readable status words.

Visual regression snapshots cover the full-page camera overview, the live zoomed region, and compare mode at 1280 x 720. Golden-path screen recordings are written to `e2e/videos/golden-path-853x450.webm` and `e2e/videos/golden-path-1440x900.webm`.

Run the evidence suite with `npx playwright test e2e/decide-verification.spec.ts`. It currently exits nonzero because Axe catches the documented existing contrast/heading issues; viewport geometry and screenshots pass. Run `npm run verify` for lint, typecheck, unit tests, and labelled evaluation.

| Date | Check | Result | Notes |
| :--- | :--- | :--- | :--- |
| 2026-12-06 | Full-page screenshots, no horizontal overflow, heading visibility, stage geometry, and desktop non-overlap | Passed at all six viewport sizes | Saved under `e2e/screenshots/`. |
| 2026-12-06 | Stage full-page, zoomed-region, and compare-mode visual regressions | Passed at 1280 x 720 | Baselines saved under `e2e/decide-verification.spec.ts-snapshots/`; 2% pixel tolerance. |
| 2026-12-06 | 853 x 450 golden-path video | Captured; 72.32 seconds | `e2e/videos/golden-path-853x450.webm`. |
| 2026-12-06 | 1440 x 900 golden-path video | Captured; 84.44 seconds | `e2e/videos/golden-path-1440x900.webm`. |
| 2026-12-06 | Keyboard-only flow and Check without colour status wording | Passed | Axe was also run; its contrast findings are listed below. |
| 2026-12-06 | Axe on each screen and stage mode | Ran; fails on contrast and mobile heading checks | This task is test/docs-only, so the existing UI issues are recorded rather than changed. |
| 2026-12-06 | `npm run verify` | Passed | Lint, typecheck, 186 tests, 182/182 eval checks; wronglyConfirmed=0. |

### Axe findings

The viewport suite fails its accessibility assertions on current visual contrast:

- The Paste character count uses `#778575` on `#efe6d0` at 3.13:1 (required 4.5:1).
- Coral-filled actions use white text on `#ff6f59` at 2.73:1.
- The Review hint text is 4.07:1.
- The question rationale and Brief open-question count use required coral text `#B8432F` on `#efe6d0` at 4.35:1.
- The Rhea header tagline is 2.40:1 at desktop and 2.43:1 in the compact viewport.
- Axe reports a missing level-one heading in the Decide screen at 853 x 450, 768 x 1024, and 390 x 844.

The same UI findings recur across the respective screens, stage preview/explaining/compare states, and viewports. These checks intentionally remain failing so the violations are visible instead of excluded from axe.

### Not yet verified

- Video files were duration-checked but have not yet been manually watched end-to-end.
- Not every motion described in the earlier interaction requests is represented in these two golden paths; the recordings capture the page camera, option comparison/selection, stage interactions, and step changes that are present.

## Rhea Studio verification (2026-12-12)

| Date | Check | Measured | Budget | Status |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-12 | Studio Vitest suite (`tests/studio/`) | 15 files, 45/45 tests passed | All pass | Pass |
| 2026-12-12 | Code splitting (`tests/studio/splitting.test.ts`) | `StudioLoader` uses `next/dynamic(..., { ssr: false })`; main & Decide exclude Studio imports | No Studio code in main bundle | Pass |
| 2026-12-12 | Render counts (`tests/studio/render-count.test.tsx`) | 0 block re-renders across 20 colour token updates | 0 re-renders on token changes | Pass |
| 2026-12-12 | Commit pipeline (`tests/studio/commit.test.tsx`) | 60 slider `input` events + 1 `pointerUp` = 1 store action, 1 history entry | 1 action/history per drag | Pass |
| 2026-12-12 | Accessibility (`tests/studio/a11y.test.tsx`, axe-core) | 0 serious or critical violations across Design, Page, and Block tabs | 0 serious/critical | Pass |
| 2026-12-12 | `npm run lint` | 0 errors (2 pre-existing warnings in `InteractiveEffects.tsx`) | 0 errors | Pass |
| 2026-12-12 | `npm run typecheck` | 0 errors | 0 errors | Pass |
| 2026-12-12 | `npm run eval` | 56 requests, 182/182 matched, `wronglyConfirmed=0` | 100% match, 0 false confirmed | Pass |
| 2026-12-12 | `npm run bundle:check` (`scripts/bundle-check.ts`) | Blocked in offline sandbox (`next/font/google` fetch requires network) | <= 120 KB gzip delta | Not yet measured |
| 2026-12-12 | Playwright CDP perf (`tests/studio/perf.e2e.ts`) | Not run in offline sandbox (requires running Next.js build/server + browser) | <= 50 ms task, < 200 ms p98, >= 55 fps, < 20 MB heap, < 2.5 s 4x load | Not yet measured |

### Notes on full `npm test` run (2026-12-12)
- `tests/illustrations.test.ts` fails 2 cases for the newly added `userAccounts` topic (`data/option-illustrations.json` does not yet have illustration frames for `userAccounts`).
- `components/InteractiveEffects.test.tsx` has 1 failing test (`does not override passive paper cards or neutral preview examples`).
- 853 x 450 is emulated viewport sizing, not a measured real-browser 150% zoom session.
- Chrome Performance-panel frame rate has not been measured.
