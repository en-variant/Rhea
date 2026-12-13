# Rhea Studio v3 Feature Matrix (Verified 2026-12-13)

| Feature | Status | How Verified | Date |
| --- | --- | --- | --- |
| Colour matching & Schema v2 (`lib/studio/colour.ts`) | Works | `tests/studio/colour.test.ts` (6 tests), `e2e/studio-colour-v2.spec.ts` | 2026-12-13 |
| Smart & AI planning (`lib/studio/understand.ts`, `plan.ts`, `aiPlan.ts`, `/api/ai/plan`) | Works | `tests/studio/ai-plan.test.ts` (5 tests), `e2e/studio-planning.spec.ts` (2 tests) | 2026-12-13 |
| Section catalogue, Tier A/B, SVG thumbnails (`lib/studio/thumbs.ts`), 12 pages / 24 blocks | Works | `tests/studio/catalogue.test.tsx` (9 tests), `tests/studio/schema.test.ts` (7 tests) | 2026-12-13 |
| Stock photos (`GET /api/stock`, `GET /api/studio/photos`, `POST /api/stock/track`) | Works | `tests/studio/photos.test.ts` (4 tests) | 2026-12-13 |
| Entry flow & Design gate (`/studio/gate`, `rhea-studio-level-v1`) | Works | `tests/studio/gate.test.tsx` (4 tests), `e2e/studio-gate.spec.ts` (3 viewports + axe) | 2026-12-13 |
| Unified camera & 25-step tour (`camera.ts`, `SpotlightTour.tsx`) | Works | `tests/studio/tour.test.tsx` (5 tests incl. fast-check), `e2e/studio-tour.spec.ts` (100/120/150% zoom + axe) | 2026-12-13 |
| Full screen editing mode (`StudioClient.tsx`, `StepPages.tsx`, `SectionCard.tsx`) | Works | `e2e/studio-fullscreen.spec.ts` (Esc order, render count invariance, 390x844, axe) | 2026-12-13 |
| Landing page & handwriting accents (`LandingExperience.tsx`, `HandUnderline.tsx`, `Kalam`) | Works | `e2e/landing-handwriting.spec.ts` (3 viewports, font blocking, reduced motion, axe) | 2026-12-13 |
| AI questions reliability & `/debug/ai`, `/api/health`, `scripts/ai-smoke.mjs` | Works | `tests/studio/ai-questions.test.ts` (5 tests), live `scripts/ai-smoke.mjs` | 2026-12-13 |
| BriefSnapshot & printable A4 brief (`/api/snapshots`, `/brief/[id]/print`) | Works | `tests/studio/snapshots.test.tsx` (2 tests) | 2026-12-13 |
| PDF binary download (`@react-pdf/renderer`, Stage 2) | Not built | Intentionally deferred; `window.print()` A4 Save-as-PDF works | 2026-12-13 |
| Freelancer profile, estimate engine & directory (`/freelancers`, `/account`) | Works | `tests/studio/freelancers.test.ts` (3 tests) | 2026-12-13 |
| Brief requests, inbox & polling chat (`/inbox`, `/inbox/[id]`, `/api/conversations`) | Works | `tests/studio/chat.test.ts` (2 tests) | 2026-12-13 |
| Demo freelancers & Judge tour (`scripts/seed-demo.mjs`, `LandingExperience.tsx`) | Works | `tests/studio/demo.test.ts` (2 tests) | 2026-12-13 |
| Core Rhea engine (`scripts/eval.ts`) | Works | `npm run eval` (56 requests, 182/182 matched, `wronglyConfirmed=0`) | 2026-12-13 |
