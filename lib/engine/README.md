# Rhea Rules Engine (`lib/engine/`)

Deterministic, fail-safe TypeScript engine that classifies client project requests into `confirmed`, `unclear`, or `missing` with exact character-offset quotes (`text.slice(start, end) === quote.text`).

## Core Principles
1. **Rules decide, never the LLM**: All classification happens locally in TypeScript without network calls or model inference.
2. **Fail safe**: Anything not recognised becomes `missing`. Unknown phrasing is never guessed as `confirmed`.
3. **Negations first**: Phrases like `"no blog"` are marked `confirmed` as explicit exclusions (`"You said you do not want this."`).
4. **Vague overrides**: If a vague word mapped to a topic appears in the same sentence (or before a pattern), the item stays `unclear`.

## How to Add a Checklist Topic
1. Open [`data/website.json`](../../data/website.json) or [`data/branding.json`](../../data/branding.json).
2. Append a `ChecklistTopic` object matching `lib/schemas.ts`:
   - `id`: unique snake_case identifier
   - `topic`: plain-language title shown in the UI and brief
   - `priority`: `1` (blocks work most), `2`, or `3`
   - `patterns`: case-insensitive regex sources matching explicit client statements
   - `negations`: case-insensitive regex sources matching explicit exclusions (e.g. `"\\bno blog\\b"`)
   - `question` & `whyItMatters`: plain-language guidance for non-technical clients
   - `options`: exactly two options (`A` and `B`) with relative `cost` wording only (never fixed prices)
   - `recommended`: `'A'` or `'B'`
   - `verified`: set to `true` only after human review
3. Run `npm test` to verify all invariants and regression cases pass.

## How to Add a Vague Term
1. Open [`data/vague.json`](../../data/vague.json).
2. Add `{ "term": "<phrase>", "topicId": "<topic_id>", "reason": "<plain explanation>" }`.
3. Run `npm test` to make sure existing confirmed requests are not accidentally flagged as vague.
