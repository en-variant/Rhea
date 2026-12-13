# Entry Flow & Design Gate Audit (Spec 4 Section A)

## Existing Implementation
- **Questions / Decide Screen (`components/steps/StepDecide.tsx`)**:
  - Verified `'Customise through puzzle'` and all Studio links were removed from the questions screens.
  - Last question routes to `/studio/gate` when answered/deferred (unless `designDoc.savedAt` exists).
- **Design Gate (`app/studio/gate/page.tsx`, `components/studio/DesignGate.tsx`)**:
  - Renders three keyboard-accessible radio knowledge cards (`new`, `basic`, `expert`), `'Start designing'`, `'Skip this part'`, and `'Decide later from the brief page'`.
  - Stores knowledge level in `rhea-studio-level-v1` (`lib/studio/level.ts`).
  - `'Skip this part'` appends a `design` entry (`note: 'skipped'`) to `boardLog`, sets `designSkipped = true`, and never deletes a saved design.
  - If `doc?.savedAt` exists, `DesignGate` redirects to `/studio`.
- **Help Menu (`components/studio/TopBar.tsx`)**:
  - Includes `'Tutorial level'` selector in the Help menu.
- **Brief Step (`components/steps/StepBrief.tsx`)**:
  - Renders `'Edit my design'` when `designDoc?.savedAt` exists, otherwise `'Design your layout'`.
  - Renders `VisualDirectionSection` when saved or drafted, or `'The client skipped this part. Your freelancer will propose a look.'` when `designSkipped` is true.

## Verification
- Covered by `tests/studio/gate.test.tsx` and `e2e/studio-gate.spec.ts` (axe + 1440x900, 853x450, 390x844 no horizontal scroll).
