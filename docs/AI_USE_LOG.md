# Rhea AI-Use Log

Team Zenin — maintained from Day 1 of the build window.

| Date | Area | Tool / Source | What It Produced | Reviewed & Verified By |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-05 | Project scaffold & schemas | Next.js CLI (`create-next-app`), AI coding assistant | Initial TypeScript/Tailwind/Vitest scaffold and `lib/schemas.ts` matching Section 3 contract | Chandan |
| 2026-12-05 | Rules engine (`lib/engine/`) | AI coding assistant | `segment.ts`, `analyze.ts`, `questions.ts`, `brief.ts`, `text.ts` with exact offset quotes & fail-safe rules | Chandan (verified via 14 Vitest cases + 30-request dataset) |
| 2026-12-05 | Checklists & vague lexicon (`data/`) | AI-drafted, human-verified | 18 website topics, 10 branding topics, 80 vague terms; all cost lines checked for relative-only wording | Chandan & Vishal (`verified: true`) |
| 2026-12-05 | Test dataset & copy (`tests/requests.json`, `lib/copy.ts`) | AI-assisted + manual labelling | 30 anonymised requests with expected labels and warm microcopy bank | Vishal / Chandan (`npm test`: 152/152 checks matched, 0 false confirmed) |
| 2026-12-05 | UI, Auth, Three.js & LLM route | AI coding assistant + `lucide-react`, `three`, `framer-motion`, `@anthropic-ai/sdk` | Auth flow, 4-step editorial notebook UI, Three.js backdrop & orb, `/api/questions` with 6s timeout & fallback | Chandan (verified via build, lint, unit tests, and live server checks) |
| 2026-12-05 | Remaining work (WP1-WP5) | AI coding assistant + Zustand, lz-string, JSZip, Vitest, fast-check | Persistence, share links, decision board, change requests, audited delivery-check architecture and fixtures | Chandan (21 Vitest cases; eval 152/152; strict type-check and lint) |
| 2026-12-06 | Background media | AI coding assistant; original SVG artwork | Added a reduced-motion/data-saver-aware background component and original Rhea poster art. No external video source was provided or added; any future video must have its source and license recorded here and in `README.md` before enabling `NEXT_PUBLIC_BG_VIDEO`. | Pending human review |
| 2026-12-08 | Consented business questions | Anthropic Claude Haiku 5.5 (`claude-haiku-5-5`) via configured OpenAI-compatible endpoint | After opt-in, sends the project request after hiding email addresses and phone numbers. Names and addresses are not redacted. Generates suggested follow-up questions and option effects; only explicit client choices enter the brief. | Independent 8-request review pending in [`ai-review.md`](ai-review.md) |
