# Smart & AI Planning Audit (Prompt 2 — STEP 0)

Generated before Prompt 2 implementation against `docs/studio-spec-4-smart.md` (§B, §C) and `docs/studio-spec-5-platform.md` (§A).

## 1. Understanding & Rules Planner (`lib/studio/understand.ts`, `lib/studio/plan.ts`)
- **Exists & matches Spec 4 §B–C:**
  - [lib/studio/understand.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/understand.ts) implements all 17 business types + `other`, ambiguous keyword scoring, all 8 moods, explicit & negated colour words, explicit sections, and negation matching within 4 words.
  - [lib/studio/plan.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/plan.ts) implements `planLayout(understanding, analysis, answers, options)` with `BUSINESS_TYPE_PLANS`, `NEVER_SUGGEST` rules, max 6 suggested sections, max 3 planner-added sections per page, explicit/answered/suggested levels, and palette/look/photo category recommendations.

## 2. Why Old Seeding Added Blog/Shop & Current Store Behaviour (`lib/studio/seed.ts`, `lib/studio/store.ts`)
- **Exists:**
  - `seedFromAnswers` in [lib/studio/seed.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/seed.ts) delegates to `understandRequest` + `planLayout` + `buildDocFromPlan` whenever `options.requestText` is provided, avoiding blind blog/shop insertion.
  - The legacy checklist-only path (`options.requestText === undefined`) creates sockets/blocks only from confirmed `blog` / `shop` / `userAccounts` answers.
  - `DesignDoc.plan` stores `{ understanding, plan }` in [lib/studio/store.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/studio/store.ts) and feeds `StepPlan`, `StepLook`, and `SectionPicker`.
- **Missing / Partial:**
  - Blocks on the canvas and in [SectionCard.tsx](file:///home/en_variant/Desktop/2025/Rhea/components/studio/SectionCard.tsx) do not yet display a visible `'Suggested'` chip when `block.planLevel === 'suggested'`.

## 3. AI Planner (`Spec 5 §A`)
- **Missing:**
  - `POST /api/ai/plan` route ([app/api/ai/plan/route.ts](file:///home/en_variant/Desktop/2025/Rhea/app/api/ai/plan/route.ts)) does not exist yet.
  - Currently [StudioClient.tsx](file:///home/en_variant/Desktop/2025/Rhea/components/studio/StudioClient.tsx#L156-L194) calls `/api/ai/questions` with `mode: 'classify'` only when confidence is low.
  - Deterministic post-AI validator & merge helper (`validateAndMergeAiPlan`), 8-second rules fallback, prefetching after Review completes, request-hash caching, and `'Smarter suggestions are ready.'` toast with `'Use them'` are not built yet.

## 4. Plan Screen UI (`components/studio/StepPlan.tsx`)
- **Exists:**
  - Renders `Type of site` with quote link + `Change` select, `Pages` with chips, grouped sections (`You asked for`, `From your answers`, `Suggested`) with `Remove`, `Accept all suggestions`, `Remove all suggestions`, `Left out` notes, `Look and colours`, and `Looks good, start` / `Start from a blank page`.
- **Missing (`Spec 5 §A.6–A.7`):**
  - `'Common requirements'` read-only checklist with level word (`must` / `should` / `nice`) and `'Add it'` buttons.
  - `'Why?'` popover on each suggestion showing reason and basis (`quote` / `common`).
  - `'Regenerate suggestions'` button (capped at 3 times per session).
  - `'Suggested by AI'` chip on AI-common sections and `'Standard suggestions used.'` notice on fallback.
