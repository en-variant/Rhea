# Brief Requests, Inbox & Chat Audit (Spec 5 Sections H, I, K)

## Existing Infrastructure
- **Auth & Sessions (`lib/auth/session.ts`, `lib/auth/http.ts`)**:
  - `getSessionFromRequest(request)` resolves signed-in or guest user from JWT cookie.
  - `validateOriginAndContentType(request)` enforces CSRF origin checks on mutating routes.
- **Rate Limiting (`lib/auth/rate-limit.ts`, `lib/auth/repo.mongo.ts`)**:
  - `rate_limits` MongoDB collection + in-memory fallback exist for auth routes; chat requires separate per-user limits (20/min, 300/day, 429 + `Retry-After`).
- **Header (`components/AppHeader.tsx`)**:
  - Renders navigation & account actions; does not yet show an `'Inbox'` link with unread count badge.

## Missing Against Spec 5 Sections H, I & K
1. **Data Model & Repository (`lib/chat/schema.ts`, `lib/chat/repo.ts`)**:
   - `conversations` (`id`, `clientUserId`, `freelancerUserId`, `snapshotId`, `status`: `requested | accepted | declined | closed | withdrawn`, `clientUnread`, `freelancerUnread`, `blockedBy`, `hiddenFor`, `isDemo`, `createdAt`, `updatedAt`).
   - `messages` (`id`, `conversationId`, `senderUserId`, `kind`: `text | system | brief | proposal`, `body` max 2000 plain text, `createdAt`).
   - `reports` (`id`, `conversationId`, `reporterUserId`, `reason`, `createdAt`).
2. **Send Brief Request (`app/api/conversations/route.ts`, `app/freelancers/page.tsx`)**:
   - Required consent checkbox, optional note, max 3 open requests per brief (`snapshotId`), no duplicate `(clientUserId, freelancerUserId, snapshotId)`.
   - Guests asked to create an account first with draft kept in `sessionStorage`.
3. **Inbox & Request Actions (`app/inbox/page.tsx`, `app/api/conversations/[id]/route.ts`)**:
   - Unread badges, `'Open brief'` (`/brief/[snapshotId]/print`), `'Accept and chat'`, `'Decline'` with reason chips, `'Withdraw'` for client while `requested`, `'Block'`, `'Report'`, `'Hide for me'`.
4. **Chat Page & Polling (`app/inbox/[id]/page.tsx`, `app/api/conversations/[id]/messages/route.ts`)**:
   - Two-pane desktop / single-pane mobile (`390x844`), grouped days, plain-text bubbles (no auto-links, no file uploads), optimistic send with retry, safety line, demo banner when `isDemo`.
   - Cursor polling (`afterId`): 3s while open and visible, 15s for inbox, paused when `document.hidden`, 30s backoff on errors, immediate fetch after send.
   - Participant check (403 for strangers) on every route; never log message text.
5. **Header Unread Badge (`components/AppHeader.tsx`)**:
   - Link to `/inbox` with unread count badge when signed in.
