# Rhea Freelancer-Side Rebuild — Phase 0 Codebase Audit

**Date:** 14 December 2026  
**Scope:** Full audit of routes, authentication, sessions, MongoDB persistence, chat, browser storage, and UI components prior to executing Phases 1–4 of the Freelancer-Side Build Spec.

---

## 1. Existing Architecture Inventory

### 1.1 Proxy & Page Routes

| Route | Implementation | `proxy.ts` Guard | Auth / Guest Enforcement | Role Separation |
|---|---|---|---|---|
| `proxy.ts` | `proxy()` (`matcher: ['/account/:path*', '/briefs/:path*', '/freelancer/:path*']`) | Yes | Checks valid access JWT (`verifyAccessToken`), else redirects to `/auth/refresh` or `/login?next=...`. **Note:** `/briefs/:path*` matches no existing page route (briefs are under `/brief/...`). | **None.** Allows `guest: true` and does not check `payload.role`. |
| `/workspace` | `app/workspace/page.tsx` -> `components/WorkspaceClient.tsx` | No | `requireSessionOrRefresh('/workspace')` (allows `guest: true`). | Client UI switch only: `freelancer` -> `FreelancerDashboard`; non-guest `client` -> `ClientProjects`; guest `client` -> `AuthenticatedWorkspace`. |
| `/freelancer` | `app/freelancer/page.tsx` | Yes | Passes `proxy.ts`, immediately calls `redirect('/workspace')`. | None. |
| `/freelancer/profile/[id]` | `app/freelancer/profile/[id]/page.tsx` -> `ClientProfileView` | Yes | `requireSessionOrRefresh(...)`; blocks `viewer.guest` with sign-in card. | Reads `users` via `publishedFreelancerProfile` (`role === 'freelancer' && published === true`), returning `404` otherwise. |
| `/freelancers` | `app/freelancers/page.tsx` (`FreelancersDirectoryContent`) | No | Unauthenticated public directory (`GET /api/freelancers`); loads `?snapshot=` only for non-guest signed-in user. | `SendBriefModal` disables sending for guests/freelancers/self; enforced by `POST /api/conversations`. |
| `/account` | `app/account/page.tsx` -> `AccountView` | Yes | `requireSessionOrRefresh('/account')` (allows guests; shows sign-in prompt). | UI conditionally shows `hourlyRate` & `FreelancerProfileEditor` for `role === 'freelancer'`. |
| `/inbox` & `/inbox/[id]` | `app/inbox/page.tsx`, `app/inbox/[id]/page.tsx` -> `InboxView` | No | No server-side guard; relies on `authFetch('/api/conversations')` returning `401`. | Participant IDs (`clientUserId` / `freelancerUserId`) checked in `lib/chat/repo.ts`. |
| `/inbox/[id]/proposal/[messageId]` | `app/inbox/[id]/proposal/[messageId]/page.tsx` | No | No server-side guard; fetches `/api/conversations/[id]/attachments/[messageId]`. | Enforced on API via `getMessageAttachment` participant check. |
| `/studio`, `/studio/gate`, `/studio/selftest` | `app/studio/*` -> `StudioLoader`, `DesignGate`, `StudioClient` | No | **Unauthenticated** (accessible to anonymous visitors, guests, and both roles). | None (`/studio/selftest` gated only by `isStudioTestEnabled()`). |
| `/brief/[snapshotId]/print` | `app/brief/[snapshotId]/print/page.tsx` | No | No page guard; relies on `GET /api/snapshots/[id]`. | Allows anyone when `snapshot.isPublic === true`, else owner or conversation participant. |
| `/brief/local/print` | `app/brief/local/print/page.tsx` | No | Unauthenticated; reads `useRheaStore` and `useDesignStore` from `localStorage`. | None. |
| `/choose`, `/` | `app/choose/page.tsx`, `app/page.tsx` | No | Checks `GET /api/auth/session`; allows guest `client` creation. | Allows choosing role in sign-up/onboarding. |
| `/login`, `/register` | `app/login/page.tsx`, `app/register/page.tsx` | No | Redirects to `?next` only if signed in as non-guest. | Role chosen during registration (`client` or `freelancer`). |
| `/b`, `/estimate-reference` | `app/b/page.tsx`, `app/estimate-reference/page.tsx` | No | Unauthenticated URL `#` hash viewers. | None. |

---

### 1.2 MongoDB Collections & Persistence Layer

- **Auth & User Repo (`lib/auth/repo.mongo.ts`, `lib/auth/repo.memory.ts`):**
  - `users`: `_id`, `name`, `email` (unique), `passwordHash` (bcryptjs cost 12), `role` (`'client' | 'freelancer'`), optional `business`, `focus`, `hourlyRate`, embedded `freelancerProfile`.
  - `sessions`: `_id`, `userId`, `refreshHash` (SHA-256), `family`, `expiresAt` (TTL `0`), `userAgent`.
  - `rate_limits`: `key` (unique), `count`, `expiresAt` (TTL `0`).
  - `briefs`: `_id`, `userId`, `title`, `state`, `updatedAt`. Stores **both** client projects (`state.kind === 'client-project-v1'`) and freelancer imported briefs (`state.kind === 'freelancer-import-v1'`).
- **Snapshots Repo (`lib/snapshots/repo.ts`):**
  - `briefSnapshots`: `id` (`snap_...`, unique), `ownerUserId`, `briefKey`, `version`, `hash` (SHA-256 canonical), `isPublic`, `summary`, `state`. Falls back to `globalThis.__rheaSnapshotsMemory` when `MONGODB_URI` is unset.
- **Freelancer Directory Repo (`lib/freelancers/repo.ts`):**
  - `freelancerProfiles`: `userId`, `name`, `headline`, `services`, `industries`, `hourlyRate`, `currency`, `availability`, `showInDirectory`, `isDemo`, `hoursPerPageOverride`, `updatedAt`. Falls back to `globalThis.__rheaFreelancersMemory` when `MONGODB_URI` is unset. Includes `DEMO_FREELANCERS` seed (`lib/freelancers/demoSeed.ts`).
- **Chat Repo (`lib/chat/repo.ts`):**
  - `conversations`: `id` (`conv_...`), `clientUserId`, `freelancerUserId`, `snapshotId`, `status` (`'requested' | 'accepted' | 'declined' | 'closed' | 'withdrawn'`), `clientUnread`, `freelancerUnread`, `blockedBy`, `hiddenFor`, `isDemo`.
  - `messages`: `id` (`msg_...`), `conversationId`, `senderUserId`, `kind` (`'text' | 'system' | 'brief' | 'proposal' | 'attachment'`), `body`, `attachment`, `attachmentData`.
  - `reports`: `id`, `conversationId`, `reporterUserId`, `reportedUserId`, `reason`.
  - `scheduledReplies`: TTL-indexed automated replies for demo freelancers.
- **Missing Collections:** No `jobs` (open client brief summaries), no standalone `proposals` collection/lifecycle, no `projects` / deliverables & revision-round tracking, and no `notifications` collection/endpoint.

---

### 1.3 API Endpoints

- **Auth (`app/api/auth/*`, `app/auth/refresh/route.ts`):**
  - `register`, `login`, `guest`, `session`, `refresh`, `logout`, `logout-all`, `profile`, `change-password`, `account`.
  - HS256 JWTs via `jose` (`lib/auth/tokens.ts`), HttpOnly `SameSite=Lax` cookies (`__Host-rhea_at` / `__Host-rhea_rt` in prod via `lib/auth/cookies.ts`), CSRF Origin + `Content-Type: application/json` validation (`lib/auth/http.ts`).
- **Briefs & Snapshots (`app/api/briefs/*`, `app/api/snapshots/*`):**
  - `GET/POST /api/briefs`, `DELETE /api/briefs/[id]`, `GET/POST /api/snapshots`, `GET /api/snapshots/[id]`.
- **Freelancers (`app/api/freelancers/*`):**
  - `GET /api/freelancers` (public directory from `freelancerProfiles`), `GET/PUT /api/freelancers/me`, `GET /api/freelancers/[id]` (reads `users` collection!).
- **Conversations (`app/api/conversations/*`):**
  - `GET/POST /api/conversations`, `GET/PATCH /api/conversations/[id]`, `GET/POST /api/conversations/[id]/messages`, `POST /api/conversations/[id]/attachments`, `GET /api/conversations/[id]/attachments/[messageId]`.
- **AI & Stock (`app/api/ai/*`, `app/api/questions`, `app/api/audit`, `app/api/stock/*`, `app/api/studio/photos*`).**

---

### 1.4 Client & Browser Storage

- **`lib/store.ts` (`useRheaStore`):** Persists to `localStorage['rhea-workflow-v1']` (`text`, `projectType`, `answers`, `editedBriefValues`, `currentStep`, `changeRequests`, `boardLog`, `aiConsent`, `aiEnabled`, `aiQuestions`, `ui`). **Not scoped by `userId`.**
- **`lib/studio/store.ts` (`useDesignStore`):** Persists `{ doc }` to `localStorage['rhea-design-v1']`. **Not scoped by `userId`.**
- **`lib/client-projects.ts`:** Caches projects in `localStorage['rhea-client-project:' + owner + ':' + id]` and active ID in `sessionStorage['rhea-active-client-project']`; syncs to `POST /api/briefs` (`kind: 'client-project-v1'`).
- **`components/freelancer/FreelancerDashboard.tsx`:** Guest freelancers store imported briefs in `sessionStorage['rhea-freelancer-guest:' + user.id]`.
- **`components/chat/SendBriefModal.tsx`:** Draft note in `sessionStorage['rhea-send-brief-draft:' + snapshotId + ':' + freelancerId]`.
- **`components/ChangeRequestPanel.tsx` / `lib/changeRequests.ts`:** Purely local browser state (`localStorage`) with a `"Recorded agreement (no accounts)"` stub.

---

### 1.5 Shared UI Components & Design Tokens (`app/globals.css`, `components/ui/AuthPrimitives.tsx`)

- **Primitives:** `Button` (`primary | secondary | ghost | danger`, `min-h-12`, `rounded-xl`), `Card` (`cream | soft | forest`, `rounded-2xl p-6 shadow-sm`), `HeaderRow` (`components/HeaderRow.tsx`), `AuthField` / `AuthErrorSummary` (`components/auth/AuthField.tsx`), `BriefCard` / `BriefPoint` (`components/brief/BriefKit.tsx`).
- **Tokens (`@theme inline` in `app/globals.css`):** Cream (`#F7F1E3`, `#EFE6D0`), Forest (`#1F4D3A`, `#14352A`), Coral (`#FF6F59`, `#B43B29`, `#A53B28`), Gold (`#D9A441`); Fonts (`Fraunces`, `DM Sans`, `JetBrains Mono`, `Caveat`, `Kalam`).

---

## 2. Broken Flows, Missing Features & Security Holes

### 2.1 Phase 1 Findings (Accounts, Role Separation & DB Ownership)

1. **No Separate Role Route Groups or Server Role Refusal Screens:**
   - Clients and freelancers share `/workspace`. `/freelancer` redirects straight to `/workspace`. `proxy.ts` checks neither `payload.role` nor `payload.guest` and does not protect `/workspace`, `/inbox*`, `/studio*`, `/freelancers`, or `/brief/[snapshotId]/print`.
   - `FreelancerDashboard.tsx` on current `HEAD` has no direct client-user-ID takeover input (`#received=snap_...`, share links, and `.docx`/`.json` imports are used instead), but lack of `/client/*` vs `/freelancer/*` separation, unguarded `/studio`, and unscoped browser storage break role isolation.
2. **CSRF / Method Check Gap (`lib/auth/http.ts:4`):**
   - `STATE_CHANGING_METHODS` is `new Set(['POST', 'PATCH', 'DELETE'])` — **`'PUT'` is missing**, skipping `validateOriginAndContentType` on `PUT /api/freelancers/me`.
3. **Missing API Role & Ownership Guards:**
   - `GET/PUT /api/freelancers/me` returns `401` instead of `403` when `user.role !== 'freelancer'` (`app/api/freelancers/me/route.ts:20-21, 35-36`).
   - `POST /api/snapshots` (`app/api/snapshots/route.ts:28-55`) lacks a `user.role === 'client'` check (freelancers can create brief snapshots).
   - `PATCH /api/auth/profile` (`app/api/auth/profile/route.ts:48-56`) lets client accounts set `hourlyRate`; `MongoAuthRepo.updateUserProfile` (`lib/auth/repo.mongo.ts:169`) sets `freelancerProfile` without checking `existing.role === 'freelancer'`.
   - `POST /api/briefs` (`app/api/briefs/route.ts:69-73`) only checks `user.role === 'client'` when `state.kind === 'client-project-v1'`, and `saveBrief` (`lib/auth/repo.mongo.ts:292-306`) throws an unhandled `500` (`E11000 duplicate key`) if a caller supplies another user's `briefs._id`.
   - `POST /api/audit` (`app/api/audit/route.ts:19`) and `POST /api/studio/photos/track` / `app/api/stock/track` are **completely unauthenticated** and have no CSRF/rate limits.
   - `POST /api/ai/plan`, `POST /api/ai/questions`, and `POST /api/questions` allow guest sessions and skip Origin checks (`questions/route.ts` skips completely; `ai/*` only validates if `Origin` header is present).
   - `POST /api/auth/logout-all` (`app/api/auth/logout-all/route.ts:30-33`) accepts an unverified-in-DB refresh JWT cookie (rotated/logged-out tokens can revoke sessions until expiry).
   - `resolveUserFromAccessToken` (`lib/auth/session.ts:32-34`) does not cross-check `user.role === payload.role` or session validity.
   - `deleteUserCascade` (`lib/auth/repo.mongo.ts:188-195`) orphans `briefSnapshots`, `freelancerProfiles`, `conversations`, `messages`, `reports`, and `scheduledReplies`.
4. **Client Data Not Fully DB-Backed & Shared `localStorage` Leakage:**
   - `rhea-workflow-v1` and `rhea-design-v1` are single unscoped `localStorage` keys shared across accounts/guests (`setUser` in `lib/store.ts:176-177` preserves previous state when signing in after `user === null`).
   - `rhea-client-project:*` (`lib/client-projects.ts`) is not cleared on sign-out, and `ChangeRequestPanel.tsx` operates strictly in `localStorage` without DB persistence.
   - `getSnapshotDb`, `getChatDb`, and `getFreelancersDb` bypass `getAuthRepo()` and silently fall back to process-local `globalThis` Maps when `MONGODB_URI` is unset.

### 2.2 Phase 2 Findings (Split & Incomplete Freelancer Profile)

1. **Two Disconnected Freelancer Profile Models:**
   - System A (`freelancerProfiles` collection, `PUT /api/freelancers/me`, `GET /api/freelancers`, `FreelancerProfileEditor` in `/account`, `POST /api/conversations`).
   - System B (`users.freelancerProfile`, `PATCH /api/auth/profile`, `GET /api/freelancers/[id]`, `FreelancerProfileCard` in `/workspace`, `/freelancer/profile/[id]`).
   - Publishing via Workspace (`FreelancerProfileCard`) does **not** make a freelancer appear in `/freelancers` or accept briefs via `POST /api/conversations`, and profiles in `/freelancers` fail with `404` on `/freelancer/profile/[id]`.
   - Validation schemas disagree (`FreelancerProfileInputSchema` caps `hourlyRate` at `1000`, breaking `INR` rates like `DEMO_FREELANCERS` `3500/hr`, vs `HourlyRateSchema` allowing `1..100000`).
2. **Missing Phase 2 Features:**
   - No post-signup guided 5-step setup; missing `location`, `languages`, structured `portfolio` (`title`, `description`, `images`, `link`, `role`), starting price per service, INR default, live client preview from edit view, and blocking proposals when profile is incomplete.

### 2.3 Phase 3 Findings (Job Board, Proposals, Project Workflow & Screens)

1. **Missing Open Job Board (`Find work`) & Anonymized Summaries:** Clients can only invite individual directory freelancers (`SendBriefModal`), not post `"Send my draft to freelancers"` to an open board where registered freelancers see an anonymized summary (project type, scope, timeline, features — no client name, contact details, or raw paste).
2. **Missing Proposal Lifecycle & State Machine:** No one-proposal-per-project limit (`price`, `timeline`, `message`, portfolio links), no client proposal comparison view, no `"Accept one -> auto-close others + remove from board + reveal full brief to accepted freelancer only"`, no `"In discussion" / "Accepted" / "In progress" / "In review" / "Completed" / "Cancelled"` server-enforced status transitions, no open job withdrawal, and no automatic version bump + freelancer notification when a sent brief changes.
3. **Missing Freelancer Nav & Screens:** Current `FreelancerDashboard` only toggles `"projects" | "profile"`. Missing top navigation (`Home, Find work, Projects, Messages, Profile`), `Home` overview, `Find work` filterable board, `Job detail` + proposal form, `My proposals` (sent/accepted/closed + withdraw), `Projects` (full brief, status, revision rounds, chat), and client-side `Proposals` hub.

### 2.4 Phase 4 Findings (Chat, Notifications & Auth Fetch)

1. **Token Expiry Bugs:** Raw `fetch()` instead of `authFetch` in `AppHeader.tsx`, `ClientProjects.tsx`, `BriefPackCard.tsx`, `lib/client-projects.ts`, `app/freelancers/page.tsx`, `FreelancerProfileEditor.tsx`, and `app/brief/[snapshotId]/print/page.tsx` causes silent `401` failures after 15m JWT expiry.
2. **Chat Repo Bugs (`lib/chat/repo.ts`):**
   - Blocked user can overwrite `conv.blockedBy` via `PATCH /api/conversations/[id]` (`action: 'block'`).
   - `listMessagesForParticipant` returns stale pre-update unread count (`found.conversation`) after clearing unread to `0`, and returns all 200 latest messages if `afterId` is older than the 200-message window.
   - Scheduled demo replies only execute when `listMessagesForParticipant` runs (invisible on `/inbox` or `/workspace` header badge).
   - `checkChatRateLimit` is process-memory only (`globalForChat.__rheaChatRateMem`); `InboxView.runAction` ignores non-2xx API responses; `FreelancerDashboard` cannot delete imported briefs via UI.
3. **No In-App Notification Center:** No `notifications` collection or feed for new jobs, proposals, acceptance, messages, brief edits, and status changes.

---

## 3. Reuse vs. Refactor / Delete Plan

- **Reuse:**
  - `lib/auth/tokens.ts`, `lib/auth/password.ts`, `lib/auth/cookies.ts`, `components/auth/AuthProvider.tsx` (`authFetch`).
  - `lib/snapshots/repo.ts` & `lib/snapshots/schema.ts` (immutable SHA-256 versioned snapshots).
  - `lib/chat/attachments.ts` & `lib/chat/file-attachment.ts` (proposal & verified file attachments).
  - `lib/freelancer.ts`, `lib/freelancer-estimate.ts`, `lib/estimate/calc.ts`, `lib/estimate/format.ts`.
  - `components/ui/AuthPrimitives.tsx` (`Button`, `Card`), `components/HeaderRow.tsx`, `components/brief/BriefKit.tsx`, and CSS tokens in `app/globals.css`.
  - Client flow components (`/choose`, `StepPaste` -> `StepReview` -> `StepDecide` -> `StepBrief`, `/studio`) untouched visually and behaviorally.
- **Refactor / Consolidate:**
  - Role-separated `/client/*` and `/freelancer/*` route groups + hardened `proxy.ts` + explicit `403` Role Refusal screens + full API ownership/role/CSRF guards + strict DB persistence for all client workspace drafts/answers/studio states.
  - Single canonical `FreelancerProfile` model merging `freelancerProfiles` and `users.freelancerProfile` + guided setup + INR default + completeness gate.
  - Server-enforced `jobs`, `proposals`, `projects` (with revision rounds), and `notifications` collections, wired into shared components across client and freelancer views.
  - Chat hardening (`authFetch`, `block` lock, unread sync, DB rate limiting, error feedback) and cascade account deletion.
- **Delete / Deprecate After Consolidation:**
  - Duplicate freelancer profile editor/schema (`components/freelancers/FreelancerProfileEditor.tsx` & redundant `users.freelancerProfile` split once unified).
  - Local-only fake `"Recorded agreement (no accounts)"` inside `components/ChangeRequestPanel.tsx`.
  - Legacy redirect stubs (`app/freelancer/page.tsx`, `app/page2/page.tsx`, `app/page2/workspace/page.tsx`) once canonical routes are live.

---

## 4. Phased Implementation Plan

1. **Phase 1 — Accounts, Route Separation, Role Enforcement & DB Ownership:** Separate `/client` and `/freelancer` route groups with clear `403` role-refusal screens; harden `proxy.ts`, `lib/auth/http.ts` (`PUT`), session/logout-all/brief/snapshot/audit/AI auth & role guards; clear/scope browser storage (`rhea-workflow-v1`, `rhea-design-v1`, `rhea-client-project:*`) and persist client drafts, answers, studio docs, and change requests in MongoDB tied to `user.id`; cascade delete; verify with automated unit + Playwright tests and stop.
2. **Phase 2 — Unified Freelancer Profile & Guided Setup:** Consolidate freelancer profile schema & API, default INR currency + per-service pricing + hourly option, location, languages, structured portfolio items, guided setup flow, edit + client preview page, and completeness check gating proposals; verify and stop.
3. **Phase 3 — Job Board, Anonymized Summaries, Proposals, Project Lifecycle & Screens:** Build `jobs`, `proposals`, `projects`, and role-enforced statuses (`Draft` -> `Cancelled`), anonymized job board (`Find work`), `Send my draft to freelancers`, 1-per-project proposals, client comparison & accept-one (closing others + unlocking full brief), brief edit version bump + notifications, and shared UI across `Home`, `Find work`, `Projects`, `Messages`, `Profile` (+ client `Proposals` view); verify and stop.
4. **Phase 4 — Chat Hardening, Notifications & Two-Browser E2E Matrix:** Real `notifications` collection/API/UI, `authFetch` everywhere, `lib/chat/repo.ts` fixes, phone layout polish, and full 2-client + 2-freelancer cross-browser access & live chat Playwright test suite.
