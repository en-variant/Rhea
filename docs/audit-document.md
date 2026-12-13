# BriefSnapshot & Printable Document Audit (Spec 5 Sections E & F)

## Existing Implementation
- **Briefs API (`app/api/briefs/route.ts`, `lib/auth/repo.mongo.ts`)**:
  - `getMongoClient()` connects to `MONGODB_URI` / `MONGODB_DB`.
  - `app/api/briefs/route.ts` saves/lists `BriefRecord`s (200 KB state limit, 50 per user, signed-in accounts only).
- **Brief Step (`components/steps/StepBrief.tsx`)**:
  - Renders the editable brief, `VisualDirectionSection`, and copy/share buttons, and uses Tailwind `print:` utilities.
  - Does not yet have the `'Brief pack'` card, immutable `BriefSnapshot` versioning, or `/brief/<snapshotId>/print` A4 document page.

## Missing Against Spec 5 Sections E & F
1. **BriefSnapshot Model & Routes**:
   - Need `lib/snapshots/schema.ts` + `lib/snapshots/repo.ts` (immutable `briefSnapshots` collection in MongoDB, version per `briefKey`, SHA-256 hash of canonical JSON, summary counts, 50 per user, max 200 KB state, `isPublic` default `false`).
   - Need `POST /api/snapshots` and `GET /api/snapshots/[id]` (accessible to owner, participant in a conversation referencing it, or anyone when `isPublic === true`; returns 403/404 for strangers).
   - Guests can build and print/export the document locally, but cannot store server snapshots.
2. **Printable Document Page (`/brief/[snapshotId]/print`)**:
   - Cover + 8 sections + receipts marked by underline & superscript numbers + repeating footer with snapshot id, version, and hash + A4 `@page` print stylesheet (`break-inside: avoid`, `break-after: page`).
   - Also works as the read-only web view, with `'Download PDF'` calling `window.print()` and showing `'Choose Save as PDF.'`.
3. **Brief Pack Card on `StepBrief.tsx`**:
   - Displays current version & short hash, `'Open'`, `'Download PDF'`, `'Copy link'`, `'Send to a freelancer'` (links to `/freelancers?snapshot=<id>`), and `'Send an update'` (creates new version + `'What changed'` diff list).
4. **Photos & Page Pictures in Document (`Spec 5 §F`)**:
   - Credits always included; `'Include reference photos'` toggle respected.
5. **Stage Two PDF Download (`@react-pdf/renderer`)**:
   - Deferred until Stage 1 passes; dynamically imported on click if needed.
