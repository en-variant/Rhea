# Landing Page & Handwriting Accents Audit (Spec 5 Section D)

## Existing State
- **Routes**:
  - `app/page.tsx` re-exports `app/choose/page.tsx`, which renders `components/LandingExperience.tsx`.
- **Fonts (`app/layout.tsx`, `app/globals.css`)**:
  - `Fraunces`, `DM_Sans`, `JetBrains_Mono`, and `Caveat` (`preload: true`, `display: 'swap'`) are loaded via `next/font/google`.
  - `Kalam` is not yet loaded in `app/layout.tsx` (Spec 5 §D specifies `Kalam` with `preload: false`, `display: 'swap'` for short handwritten margin notes).
  - `--font-hand` is mapped to `--font-caveat` in `app/globals.css`.
- **Landing Experience (`components/LandingExperience.tsx`)**:
  - Currently renders the notebook hero, role chooser, thread slider, and question cards, but lacks:
    - Hand-underlined accent word(s) on the Fraunces headline (inline SVG path drawing once per session, static under reduced motion).
    - Sticky-note cards for the three steps with handwritten numbers (`>= 20px`).
    - Static hand-drawn arrow / margin doodle as decorative SVG (`aria-hidden="true"`).
    - CSS mock receipt with one highlighted quote that highlights on hover or focus.
    - `'Who is it for'` pair with handwritten captions.
    - Final line and primary button `'Start the 3-minute tour'`.
- **Paste Hero (`components/steps/StepPaste.tsx`) & Design Gate (`components/studio/DesignGate.tsx`)**:
  - `StepPaste.tsx` has a `font-hand` step label (`>= 20px`), but lacks the hand-underlined accent on its hero heading.
  - `DesignGate.tsx` lacks a handwritten accent word/underline on its heading.
