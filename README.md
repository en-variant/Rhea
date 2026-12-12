# Rhea — Receipts for Every Requirement

Rhea is a direct medium between a client and a freelancer built by Team Zenin (Chandan, Raziq G S, and Vishal Gowda R). A client signs in and pastes a project request, and a deterministic TypeScript rules engine sorts every requirement into **Confirmed**, **Unclear**, or **Missing**, citing exact character-offset quotes from the client's own words so nothing is silently assumed. An optional Claude API route rewrites open questions into warm, plain language (with full offline fallback when no API key is configured), showing each option's relative effect on time, work, and cost, before producing an editable Markdown brief and deliverables checklist where every unresolved field stays loudly marked **To be confirmed**.

## Architecture & Disclosure

- **Rules engine (`lib/engine/`)**: Pure TypeScript (`Intl.Segmenter` with regex fallback) + verified JSON checklists (`data/website.json`, `data/branding.json`, `data/vague.json`). Classification is 100% deterministic; unknown phrasing fails safe to `missing`.
- **Optional LLM rewording (`app/api/questions/route.ts`, `lib/llm/redact.ts`)**: Emails and phone numbers are redacted before leaving the browser; Claude (`@anthropic-ai/sdk`) only rephrases wording and never adds facts, prices, or consequences. Works cleanly with `ANTHROPIC_API_KEY` omitted.
- **Auth & UI (`lib/auth.ts`, `app/api/auth/*`, `components/`)**: HMAC-SHA256 signed cookie session auth, Zustand workflow store, editorial notebook design system (Fraunces, DM Sans, JetBrains Mono, Caveat), Lucide icons, Framer Motion, and Three.js ambient & decision-progress visuals.
- **AI-generated business questions (`app/api/ai/questions/route.ts`)**: With the client's consent, request text is sent to the configured OpenAI-compatible endpoint using Claude Haiku 5.5 (`claude-haiku-5-5`). A simple redactor hides email addresses and phone numbers only; names and street addresses are not redacted. The generated questions are suggestions, their effects are general, and the freelancer confirms decisions. See [`docs/AI_USE_LOG.md`](docs/AI_USE_LOG.md), [`docs/ai-review.md`](docs/ai-review.md), and the [privacy notice](/privacy).
- **AI Assistance & Verification**: See [`tests/requests.json`](tests/requests.json) (30 labelled requests for the deterministic rules engine).

## Local Setup

```bash
npm install
npm test
npm run eval
npm run typecheck
npm run lint
npm run verify
npm run dev
```

Optional `.env.local` (never commit):

```env
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-haiku-5-5
AI_BASE_URL=
AI_API_KEY=
AI_MODEL=claude-haiku-5-5
AUTH_SECRET=replace-with-a-random-secret
```

## Remaining Work Implemented

- Zustand persistence for text, project type, answers, brief edits, change requests, and decision log.
- Hash-based share links with read-only brief routes, plus JSON export/import fallback.
- Decision socket board with list fallback and append-only decision timeline.
- Recorded change requests with hand-written impact and two-party typed-name timestamps.
- Feature-flagged single-HTML delivery check with sandboxed iframe and deterministic structure checks.
- Evaluation gate: `npm run eval` reports `30 requests | 152/152 checks matched | wronglyConfirmed=0`.

## Known Limitations

- Rules engine coverage is English and optimized for website/branding checklists.
- The redaction helper is pattern-based and does not detect names or addresses.
- Delivery checking is structural, not a quality or runtime-function check; backend-dependent pages may not fully render.
- Agreements are recorded names and timestamps, not authenticated two-party signatures or live sync.
- Share-link hashes contain the request text and must not be shared publicly.

## Rhea Studio

- **Closed design reference**: Every control in `/studio` is a fixed list, fixed range, or validated hex colour (`lib/studio/schema.ts`), scoped to `.studio-canvas` via `--d-*` CSS custom properties and `data-*` attributes. The Studio never edits the client's answers.
- **Demo-only blocks**: Forms (`contactForm`, `loginForm`, `registerForm`, `newsletter`) and commerce (`shopGrid`) are interactive in Preview mode for validation and feedback only and never send or store data.
- **Performance budgets**: Code-split route (`app/studio/page.tsx` via `next/dynamic` with `ssr: false`), imperative rAF token writes so blocks never re-render on token changes, `content-visibility: auto` for off-screen blocks, debounced persistence (500 ms) and checks (300 ms in `requestIdleCallback`), <= 120 KB gzip route delta, <= 2.5 s ready under 4x CPU slowdown, <= 200 ms INP, >= 55 fps slider drags, <= 50 ms drag tasks, and < 20 MB heap growth after 200 edits.
- **What changed from Round 1**: Designing a site reference was out of scope in Round 1; reason: clients could not picture options in words. Studio adds a closed visual puzzle seeded from confirmed answers, a Brief visual-direction section, and a read-only token/export view on shared links (`/b#d=...`).

Enable the single-HTML delivery checker with `NEXT_PUBLIC_ENABLE_DELIVERY=true`.

## Background media

Paste, Review, and Brief headers use the reusable background layer; other screens retain the static paper texture. The supplied `public/media/bg-poster.svg` is original Rhea artwork with no external source. No video is included yet. Add only a video with permission to distribute it, document its source and license here and in [`docs/AI_USE_LOG.md`](docs/AI_USE_LOG.md), then set `NEXT_PUBLIC_BG_VIDEO=true` at build time. See [`docs/background.md`](docs/background.md) for asset specifications and encoding commands.

## Deploy to Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Set environment variables in Vercel Project Settings:
   - `ANTHROPIC_API_KEY` (optional — app falls back cleanly to verified engine questions if absent)
   - `ANTHROPIC_MODEL` (optional, defaults to `claude-haiku-5-5`)
   - `AUTH_SECRET` (recommended for production session cookies)
3. Deploy — `next build` requires no external database.
