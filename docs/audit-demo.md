# Demo Freelancers & Judge Tour Audit (Spec 5 Section J)

## Existing Implementation
- `lib/chat/repo.ts` already includes `scheduleAutomatedDemoReply` and `deliverDueScheduledReplies` (with TTL index on `scheduledReplies` and `label: 'Automated demo reply'`).
- `app/freelancers/page.tsx` and `components/chat/InboxView.tsx` already render the `'Demo freelancer'` badge and `'Demo freelancer. Replies are automated.'` banner when `isDemo` is true.
- `app/api/auth/guest/route.ts` signs in as a guest client or freelancer.

## Missing Against Spec 5 Section J
1. **`scripts/seed-demo.mjs` & `npm run seed:demo`**:
   - Idempotent script that seeds 8 demo user accounts + 8 `freelancerProfiles` (`Demo freelancer A` through `Demo freelancer H`) with varied rates, currencies (`USD`, `EUR`, `GBP`, `INR`), industries, and services, `isDemo: true`, `showInDirectory: true`.
   - Refuses to run when `NODE_ENV === 'production'` unless `SEED_DEMO=true`.
   - No fake photos, ratings, or verified claims.
2. **Judge Tour Button (`components/LandingExperience.tsx`)**:
   - Add `'Judge tour'` button on the landing page that signs in as a guest client (`POST /api/auth/guest`), loads a rich sample cafe request into `rhea-workflow-v1`, and lands cleanly on `/freelancers` (or `/workspace` with sample ready) with a clear fallback message if no database is available.
3. **Tests (`tests/studio/demo.test.ts`)**:
   - Seeding twice creates zero duplicates.
   - Refuses to run in production unless `SEED_DEMO=true`.
   - Sending a brief / message to a demo freelancer produces one automated reply labelled `'Automated demo reply'` referencing the snapshot's open questions.
