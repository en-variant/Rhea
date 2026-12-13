# Camera & Tour Audit (Spec 4 Section G)

## Existing Implementation & Reproduced Bug Causes
1. **Duplicate / Ad-hoc Zoom Logic**:
   - `components/studio/tour/SpotlightTour.tsx` applies `el.style.transform = scale(1.03)` directly to the target DOM node after `getBoundingClientRect()`, without a shared `camera.ts` module or bounded pan/zoom math.
   - `components/stage/OptionStage.tsx` uses separate stage layout logic without `camera.ts`.
2. **Root Causes of Reported Bugs**:
   - **Bug 1 (Moves to another page/step and never returns)**: `SpotlightTour` calls `onSelectStudioStep(currentStep.preferredStep)` when advancing steps, but does not capture a `TourSnapshot` when the tour opens and does not restore `step`, `activePageId`, `openSectionId`, `advancedOpen`, `trying`, or scroll position on Skip, Esc, or completion.
   - **Bug 2 (Zoom overshoots off-screen at 100/120/150% browser zoom)**: Measuring `getBoundingClientRect()` without waiting for fonts/layout settle or clamping translation/scale against the viewport/container box allows targets near edges or inside scrolled panels to clip outside the visible viewport.

## Missing Against Spec 4 Section G
1. **Single `components/studio/camera.ts` module**:
   - Pure `computeCamera(targetRect, containerRect, options)` returning bounded `{ scale, tx, ty, fallbackSpotlightOnly }`, clamping scale (`1.0` to `1.8`, falling back to spotlight-only for tiny/oversized targets or reduced motion) and clamping translation so the wrapper never leaves its box.
   - `OptionStage` and `SpotlightTour` both import from `components/studio/camera.ts`.
2. **Session Snapshot, Restore Stack & Keep/Discard Prompt**:
   - Capture `TourSnapshot` on open (`step`, `activePageId`, `selectedBlockId`, `openSectionId`, `advancedOpen`, `trying`, `scrollTop`, `docSnapshot`).
   - Restore UI state on Skip, Esc, route change, or completion, plus `'Reset view'` button and `'Keep what you changed while learning?'` prompt if the client made edits during the tour.
3. **Focus Trap, Progress Bar & 25 Targets**:
   - Trap Tab/Shift+Tab inside the tour card, keep Esc/Skip step/Skip tour working, show progress bar, and verify all 25 `data-tour` targets exist (with step 19 photo step shown only when `photosEnabled`).
