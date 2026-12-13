# Freelancer Profiles, Estimate Engine & Directory Audit (Spec 5 Section G)

## Existing Implementation
- **Roles & Hourly Rate (`lib/auth/schemas.ts`, `components/auth/AccountView.tsx`, `components/auth/RegisterForm.tsx`)**:
  - `RoleSchema` supports `'client' | 'freelancer'`.
  - Users can store an optional `hourlyRate: { amount, currency }` (`USD`, `EUR`, `GBP`, `INR`, `AUD`, `CAD`).
- **Missing Against Spec 5 Section G**:
  1. **`freelancerProfiles` Collection & Validation (`lib/freelancers/schema.ts`, `lib/freelancers/repo.ts`)**:
     - Closed lists for `industries`, `services`, `currencies` (`USD`, `EUR`, `GBP`, `INR`), `availability` (`available`, `limited`, `booked`), `showInDirectory` (default `false`), `isDemo` (default `false`), `bio` (max 300), `hourOverrides` (optional per-topic hour overrides).
     - Public projection (`PublicFreelancerProfile`) strips private user fields (email, password hash).
  2. **Account Profile Editor (`components/freelancers/FreelancerProfileEditor.tsx` inside `AccountView.tsx`)**:
     - `'My freelancer profile'` section for freelancer accounts with `'Show me in the directory'` toggle (default off) and live card preview.
  3. **Estimate Engine (`lib/estimate/calc.ts`, `lib/estimate/format.ts`)**:
     - Computes hour ranges `[minHours, maxHours]` from confirmed snapshot/answer choices and optional freelancer hour overrides.
     - Computes money ranges only when a numeric `hourlyRate` is present; otherwise `'Rate on request'` or `'Ask for a quote'` when hours are missing.
  4. **Directory & Compare (`app/freelancers/page.tsx`, `app/api/freelancers/route.ts`, `app/api/freelancers/me/route.ts`)**:
     - Filters (industry, service, availability), sorting (never mixes currencies when sorting by price), cards with estimate line + `'Why this match'`, currency switch, honest empty states, no fake ratings or reviews, and a Compare drawer for up to 3 freelancers.
     - Works seamlessly with `?snapshot=<id>` from the Brief pack card (`'Send to a freelancer'`).
