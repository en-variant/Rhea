# Security & Honesty Review (Spec 5 Prompt 14)

## 1. Authorisation & Access Control
- **`/api/snapshots` & `/api/snapshots/[id]`**:
  - `POST` requires authenticated non-guest session + CSRF origin check (`validateOriginAndContentType`). Enforces 200 KB state limit and 50 snapshots per user.
  - `GET` checks `snapshot.isPublic || snapshot.ownerUserId === viewerUserId || isConversationParticipant(id, viewerUserId)`. Strangers receive `403` (verified in `tests/studio/snapshots.test.tsx`).
- **`/api/freelancers` & `/api/freelancers/me`**:
  - Public `GET /api/freelancers` returns `PublicFreelancerProfile[]` ONLY where `showInDirectory === true`, stripping email and passwordHash (verified in `tests/studio/freelancers.test.ts`).
  - `PUT /api/freelancers/me` requires authenticated `freelancer` role + CSRF origin check.
- **`/api/conversations`, `/api/conversations/[id]`, `/api/conversations/[id]/messages`**:
  - Every route verifies authenticated non-guest user AND participant (`clientUserId === user.id || freelancerUserId === user.id`), returning `403` for third parties (verified in `tests/studio/chat.test.ts`).
  - Mutating routes enforce `validateOriginAndContentType` (including Preview/app URL host checks in `lib/auth/http.ts`).

## 2. Rate Limits, Input Limits & Secrets
- **Chat rate limiting**: 20 messages/minute and 300 messages/day per user, returning HTTP `429` with `Retry-After` header (verified in `tests/studio/chat.test.ts`).
- **Input limits**: Messages capped at 2000 chars plain text; conversation notes capped at 1000 chars; max 3 open requests per brief; no file uploads; no auto-links or HTML rendering in bubbles.
- **Secrets**: `UNSPLASH_ACCESS_KEY`, `AI_API_KEY`, and `MONGODB_URI` are never referenced in `components/` or client pages (`grep` returned clean).
- **Demo seed guard**: `scripts/seed-demo.mjs` and `lib/freelancers/demoSeed.ts` refuse to run when `NODE_ENV === 'production'` unless `SEED_DEMO=true` (verified in `tests/studio/demo.test.ts`).
- **Payment safety**: `CheckoutFormBlock.tsx` keeps Payment as non-editable demo-only boxes with no real payment SDKs (`tests/studio/catalogue.test.tsx`).

## 3. Honesty Review
- Zero fake ratings, reviews, `"verified"` badges, `"secure payments"`, or `"guaranteed"` claims in UI components.
- Demo freelancers are labelled `'Demo freelancer'` in directory cards, `'Demo freelancer. Replies are automated.'` in chat, and `'Automated demo reply'` on each scheduled reply.
- AI-suggested sections carry `'Suggested'` / `'Suggested by AI'` chips with removable one-click controls.
