# Scope Guard

The default UI uses simple change requests: original requirement and requested change. No financial baseline is required. The authenticated sender confirms on submission; the recipient approves or declines. Approved amendments appear in the linked brief, preserving the original snapshot. The financial workflow described below is retained for legacy API records, not exposed in the simple UI.

Scope Guard is the server-authoritative change-request workflow for a canonical
`ProjectRecord`.

## Data model

- `scopeBaselines`: one immutable baseline per project.
- `scopeChangeRequests`: append-only current records and versioned decision history.
- `projects.baselineId`: links the canonical project to its baseline.
- `projects.currency`: stores the project currency.

Direct brief projects and marketplace proposal projects both use the same models.
A chat conversation is optional.

## State machine

Baseline:

- `pending` after creation.
- `approved` only after client and freelancer both record matching typed names.

Change requests:

- `pending`
- `approved` only after both participants approve the current version
- `declined` if either participant declines
- `withdrawn` is reserved for future use

Pricing is set only by the assigned freelancer. Missing pricing cannot be approved.

## Editing and approvals

Substantive edits increment `request.version`, clear existing approvals, and append
an edit event. Stale approvals for an older version are rejected.

Repeated approvals by the same user are idempotent. Concurrent approvals are
merged before the request is marked approved.

## Totals

Approved changes alone are added to the original baseline:

- original agreed estimate
- + approved change cost ranges
- = current agreed estimate

Pending and declined requests never increase the agreed estimate.

## Currency

One currency is stored on the baseline/project. Change requests must use that
currency. Rhea does not silently convert currencies.

## Security

- User IDs, roles and server timestamps come from the authenticated session.
- Typed names must match the account display name after trimming/case folding.
- Outsiders receive 404 responses.
- Approved, declined and baseline records are immutable through normal API paths.
- Completed and cancelled projects are read-only.

Typed-name approvals are authenticated acknowledgement records, not verified
legal digital signatures.

## API

- `GET/PATCH/POST /api/projects/[id]/scope`
- `GET/POST /api/projects/[id]/scope/change-requests`
- `PATCH /api/projects/[id]/scope/change-requests/[requestId]`
- `GET /api/projects/[id]/scope/export`

## Future work

Multi-currency conversion, e-signatures, request templates, dispute export,
and email notifications remain separate roadmap items.
