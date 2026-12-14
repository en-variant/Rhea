import { describe, expect, it } from 'vitest';
import { computeScopeTotals, normalizeTypedName, typedNameMatches, type ScopeBaseline, type ScopeChangeRequest } from './scope-guard';

const baseline: ScopeBaseline = {
  id: 'scope_1',
  projectId: 'project_1',
  snapshotId: 'snap_1',
  snapshotHash: 'hash',
  snapshotVersion: 1,
  snapshotState: {},
  requirements: [{ id: 'pages', label: 'pages' }],
  currency: 'USD',
  estimateVersion: 1,
  originalEstimate: { min: 1000, max: 1400 },
  originalHours: { min: 20, max: 28 },
  status: 'approved',
  approvals: [],
  createdAt: '2026-12-14T00:00:00.000Z',
  decisionLog: [],
};

function request(status: ScopeChangeRequest['status'], extraHours: [number, number], extraCost: [number, number]): ScopeChangeRequest {
  return {
    id: `cr_${status}`,
    projectId: 'project_1',
    baselineId: 'scope_1',
    sequence: 1,
    reference: 'CR-001',
    title: 'Booking page',
    description: 'Add a booking page to the agreed website.',
    type: 'new_page',
    affectedTopic: 'pages',
    affectedTopicLabel: 'Pages',
    requestedBy: 'client',
    requesterRole: 'client',
    extraHours: { min: extraHours[0], max: extraHours[1] },
    extraCost: { min: extraCost[0], max: extraCost[1] },
    currency: 'USD',
    status,
    version: 1,
    approvals: [],
    createdAt: '2026-12-14T00:00:00.000Z',
    updatedAt: '2026-12-14T00:00:00.000Z',
    decisionLog: [],
    idempotencyKey: `idem_${status}`,
  };
}

describe('Scope Guard totals', () => {
  it('counts only approved changes in the current agreed estimate', () => {
    const totals = computeScopeTotals(baseline, [
      request('approved', [8, 12], [800, 1200]),
      request('pending', [3, 5], [300, 500]),
      request('declined', [20, 20], [2000, 2000]),
    ]);
    expect(totals.originalAgreed).toEqual({ hours: [20, 28], cost: [1000, 1400] });
    expect(totals.approvedChanges).toEqual({ hours: [8, 12], cost: [800, 1200] });
    expect(totals.currentAgreed).toEqual({ hours: [28, 40], cost: [1800, 2600] });
    expect(totals.pendingPreview).toEqual({ hours: [31, 45], cost: [2100, 3100] });
  });

  it('excludes missing pricing and declined requests', () => {
    const unpriced = { ...request('pending', [3, 5], [300, 500]), extraHours: null, extraCost: null };
    const totals = computeScopeTotals(baseline, [unpriced, request('declined', [4, 6], [400, 600])]);
    expect(totals.currentAgreed).toEqual({ hours: [20, 28], cost: [1000, 1400] });
    expect(totals.pendingPreview).toEqual({ hours: [20, 28], cost: [1000, 1400] });
  });
});

describe('typed-name acknowledgements', () => {
  it('normalizes whitespace and case', () => {
    expect(normalizeTypedName('  Alex   Lee ')).toBe('alex lee');
    expect(typedNameMatches('Alex Lee', '  alex   lee ')).toBe(true);
  });

  it('rejects a different account name', () => {
    expect(typedNameMatches('Alex Lee', 'Alex Smith')).toBe(false);
  });
});
