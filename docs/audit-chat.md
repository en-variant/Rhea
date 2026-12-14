# Brief Requests, Inbox & Chat Audit (Spec 5 Sections H, I, K)

> This audit records the earlier baseline. The current request-to-project workflow and verification status are maintained at the end of this file.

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

## Current Request-to-Project Workflow

- Conversation participants and sender ownership are derived from authenticated account IDs, not matching display names. Legacy messages with ambiguous ownership render neutrally.
- Only the assigned freelancer can accept a request. The inbox opens the authorized snapshot for review, displays the original request, client answers, confirmed edits, and any valid client prototype, and requires an explicit review acknowledgement before enabling acceptance.
- Acceptance creates or reuses one freelancer project per conversation, preserves the immutable source snapshot and its hash, links the project to that conversation, and adds one acceptance event. Retrying project setup is safe.
- Estimate and design proposal delivery requires the project ID linked to that accepted conversation. A project with matching snapshot contents but linked to another conversation is rejected.
- Existing project, brief, estimate, proposal, and file access remains participant- and owner-scoped. The inbox's UI tests cover request review, acceptance gating, and linked-project delivery.

## Separate-Account Manual Verification Checklist

Run in two independent browser contexts with distinct client and freelancer accounts against the same local MongoDB instance:

- [x] Client creates a brief snapshot and sends it to the intended freelancer; verify the freelancer sees the correct project and request.
- [x] Freelancer reviews the complete brief and any available prototype, then accepts; verify acceptance is unavailable before review acknowledgement.
- [x] Verify project linkage and retry acceptance without duplicate project/event; route tests also compare the archived snapshot state and hash to the original.
- [x] Exchange messages in both directions without refreshing.
- [ ] Switch conversations and verify unread counts clear only for the reader in both browser contexts.
- [x] Deliver estimate revisions and a design proposal through two authenticated local-Mongo contexts; verify immutable message snapshots and reject a duplicate project with the same brief.
- [ ] Exercise the estimator UI controls for estimate/design delivery from the two-account browser pages.
- [x] Deliver a supported PDF and verify its participant-only download. Image preview and nonparticipant download remain covered by focused route/UI tests, not this browser journey.
- [x] Refresh both accounts and verify the conversation, project link, messages, and shared PDF persist.
- [x] Repeat acceptance and project setup; verify no duplicate project or acceptance event appears.

## Verification Status

- Automated route tests use signed account tokens and a memory repository; these do not substitute for a two-account browser journey.
- Mongo index initializers were run against the configured local MongoDB. Existing index definitions were inspected with `listIndexes()` before and after; equivalent indexes retained their original names, and no application documents were written.
- A local-Mongo, two-browser-context run covered request delivery, review gating, acceptance, idempotent retry, live bidirectional messaging, PDF delivery, refresh persistence, and 390/768/1440px viewport geometry. Its temporary accounts and records were removed afterward.
- Estimate/design browser delivery and conversation-switch/unread behavior still need a separate two-account pass. Do not treat every listed workflow as end-to-end verified or production-ready until those checks are completed.
