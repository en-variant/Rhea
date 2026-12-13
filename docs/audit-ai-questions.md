# AI Questions Audit (Prompt 9 — STEP 0)

Diagnosed by inspecting [lib/ai/client.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/ai/client.ts), [lib/ai/pipeline.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/ai/pipeline.ts), [lib/ai/validate.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/ai/validate.ts), [app/api/ai/questions/route.ts](file:///home/en_variant/Desktop/2025/Rhea/app/api/ai/questions/route.ts), [app/debug/ai/panel.tsx](file:///home/en_variant/Desktop/2025/Rhea/app/debug/ai/panel.tsx), [components/steps/StepReview.tsx](file:///home/en_variant/Desktop/2025/Rhea/components/steps/StepReview.tsx), and [lib/store.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/store.ts), plus live probe requests.

## Live Reproduction & Provider Check
- **Exact request URL:** `https://api.ai.kodekloud.com/v1/chat/completions` (`${AI_BASE_URL}/chat/completions`)
- **Model name:** `claude-haiku-5-5`
- **Authorization header sent:** Yes (`Authorization: Bearer <redacted>`)
- **Direct provider HTTP status & body:** `200`, body length `608` bytes, valid JSON
- **Live `/api/ai/questions` test (cafe request, guest session):**
  - HTTP `200`, `status: "ok"`, `questions: 3`, `critic: "passed"`, `ms: 22637`
  - Raw model output length: `4920` chars, valid JSON
  - Dropped by validator: `2` (`index 1` and `index 3` dropped at `stage: "validate"` for `reason: "unsafe_number"`)

## Spec 5 §B.2 Checklist (Tested & Observed Status)
1. **Wrong base URL path / missing `/v1`:** Tested — `AI_BASE_URL` already includes `/v1` (`https://api.ai.kodekloud.com/v1/chat/completions` returns HTTP 200).
2. **Wrong or unavailable model name:** Tested — `claude-haiku-5-5` is active and responds with HTTP 200.
3. **Missing Authorization header:** Verified in [lib/ai/client.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/ai/client.ts#L32) — sent as `Bearer ${apiKey}`.
4. **JSON mode unsupported by provider:** Checked — `response_format` is only sent when `AI_JSON_MODE === 'true'`; default works cleanly without it.
5. **`max_tokens` too low:** Checked — `generateAiQuestions` passes `maxTokens: 4000` (`>= 1500`).
6. **Model wraps JSON in code fences or adds prose:** **Partial gap** — `stripCodeFences` strips leading/trailing fences, but fails if the model outputs explanatory text before/after the JSON object/array (`parseModelOutput` does not extract the first `{...}` / `[...]`).
7. **Grounding check mismatch (redacted vs original, curly quotes, whitespace):** Checked — `route.ts` calls `redact(parsed.data.text)` before `generateAiQuestions`, and `validate.ts` `normalized()` applies NFKC + straight quotes + whitespace collapse + lowercase.
8. **Whole response rejected if schema min/max or one question fails:** **Real bug found** — [lib/ai/pipeline.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/ai/pipeline.ts#L58) runs `AiGenerationSchema.safeParse(value)` (`.min(3).max(5)` strict tuple) on the whole response before per-question validation, so 1 malformed question rejects all good questions; also top-level array `[...]` is rejected instead of accepted as `{ questions }`.
9. **Empty or failed result cached as ready:** Checked in [lib/store.ts](file:///home/en_variant/Desktop/2025/Rhea/lib/store.ts#L249-L255) — `completeAiQuestions` forces `finalStatus = 'failed'` when `< 3` questions, so empty/failed results are not stored as `ready`. However, `startAiQuestions` blocks auto-retry after `'failed'` (`line 241`) and limits manual retry to 1 attempt instead of 3.
10. **Consent flag / never set:** Verified — `aiConsent` / `aiEnabled` must be `'accepted'` + `true` (`StepReview.tsx`).
11. **Origin check rejects Preview/custom domains:** **Gap** — `POST /api/ai/questions` has no `validateOriginAndContentType` call; `lib/auth/http.ts` already compares against `x-forwarded-host`, `host`, and `request.nextUrl.host` (and should also allow `NEXT_PUBLIC_APP_URL` / `APP_URL` host).
12. **Rate limit counts failed attempts:** **Gap** — `reserve(ip)` increments on every request before checking if `aiConfigured()` or downstream failed.
13. **`/api/health` missing:** **Missing** — [app/api/health/route.ts](file:///home/en_variant/Desktop/2025/Rhea/app/api/health/route.ts) does not exist (`Spec 5 B.1 / B.3`).
14. **Stage reasons & UI `'No extra questions this time.'` + `'Try again'` (3 tries):** **Gap** — `route.ts` returns `status` without `stageReason` (`disabled`, `no_consent`, `provider_http_<code>`, `provider_timeout`, `parse_failed`, `schema_failed`, `all_dropped`, `ok`), `AiClientError` omits HTTP status code, `/debug/ai` uses `NODE_ENV === 'production'` instead of allowing Preview (`VERCEL_ENV === 'preview'`), and `StepReview.tsx` shows `'AI questions could not be prepared'` with `'Regenerate once'` instead of `'No extra questions this time.'` with `'Try again'` (up to 3 tries).
