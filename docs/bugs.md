# Rhea v3 Defect Log

| ID | Screen / Area | Summary | Severity | Status |
| --- | --- | --- | --- | --- |
| BUG-001 | `StepPlan.tsx` | AI loading icon had `animate-spin` looping animation. Removed `animate-spin` to keep calm non-looping motion. | S3 | Fixed |
| BUG-002 | `StepLook.tsx` & `SpotlightTour.tsx` | Axe flagged `aria-progressbar-name` on tour progressbar and `nested-interactive` on miniature look previews. Added `aria-label="Tour progress"` and `inert` on miniature previews. | S2 | Fixed (verified in `e2e/studio-tour.spec.ts`) |
| BUG-003 | `RheaThreadSlider.tsx` | Axe flagged 3.23 contrast ratio on `text-forestDeep/55` step counters. Raised to `text-forestDeep/80`. | S2 | Fixed (verified in `e2e/landing-handwriting.spec.ts`) |
| BUG-004 | `BriefPackCard.tsx` | Calling `useRouter()` broke unit tests rendering `<StepBrief />` without App Router context, and `'Copy link'` collided with `StepBrief` toolbar button. Switched to `window.location.assign()` and `'Copy print link'`. | S2 | Fixed (verified in `tests/round3-polish.test.tsx`) |
| BUG-005 | `tests/illustrations.test.ts` & `tests/illustration-render.test.tsx` | Pre-existing `userAccounts` topic added in Prompt 1 does not yet have entries in `lib/preview/illustrations.ts` (2 failed assertions). | S2 | Open (documented) |
| BUG-006 | `tests/sample-review.test.tsx` | Pre-existing test assertion on `--hfc-in` CSS property in `StepReview` failed (1 failed assertion). | S3 | Open (documented) |
| BUG-007 | `components/PaperCrumple.jsx` | Pre-existing ESLint React Compiler warnings/errors (`react-hooks/refs`, `react-hooks/set-state-in-effect`). | S3 | Open (pre-existing, untouched) |
