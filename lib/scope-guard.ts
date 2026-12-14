import { z } from 'zod';
export type ScopeRequestStatus = 'pending' | 'approved' | 'declined' | 'withdrawn';
export type ScopeRequestType = 'new_page' | 'new_feature' | 'modification' | 'removal';
export type ScopeCurrency = 'USD' | 'EUR' | 'GBP' | 'INR' | 'CAD' | 'AUD';

export interface ScopeApproval {
  userId: string;
  role: 'client' | 'freelancer';
  typedName: string;
  approvedAt: string;
  requestVersion: number;
}

export interface ScopeDecisionEvent {
  id: string;
  type: 'created' | 'priced' | 'edited' | 'approved' | 'declined' | 'withdrawn';
  actorUserId: string;
  actorRole: 'client' | 'freelancer';
  at: string;
  version: number;
  note?: string;
  details?: Record<string, unknown>;
}

export interface ScopeBaseline {
  id: string;
  projectId: string;
  snapshotId: string;
  snapshotHash: string;
  snapshotVersion: number;
  snapshotState: unknown;
  requirements: Array<{ id: string; label: string }>;
  currency: ScopeCurrency;
  estimateVersion: number;
  originalEstimate: { min: number; max: number };
  originalHours: { min: number; max: number };
  status: 'pending' | 'approved';
  approvals: ScopeApproval[];
  createdAt: string;
  approvedAt?: string;
  decisionLog: ScopeDecisionEvent[];
}

export interface ScopeChangeRequest {
  id: string;
  projectId: string;
  baselineId: string;
  simple?: boolean;
  sequence: number;
  reference: string;
  title: string;
  description: string;
  type: ScopeRequestType;
  affectedTopic: string;
  affectedTopicLabel: string;
  requestedBy: string;
  requesterRole: 'client' | 'freelancer';
  extraHours: { min: number; max: number } | null;
  extraCost: { min: number; max: number } | null;
  currency: ScopeCurrency;
  status: ScopeRequestStatus;
  version: number;
  approvals: ScopeApproval[];
  declinedBy?: string;
  declinedAt?: string;
  declineReason?: string;
  createdAt: string;
  updatedAt: string;
  decisionLog: ScopeDecisionEvent[];
  idempotencyKey: string;
  supersedesId?: string;
}

export interface ScopeTotals {
  originalAgreed: { hours: [number, number]; cost: [number, number] };
  approvedChanges: { hours: [number, number]; cost: [number, number] };
  currentAgreed: { hours: [number, number]; cost: [number, number] };
  pendingPreview: { hours: [number, number]; cost: [number, number] };
  declinedExcluded: { hours: [number, number]; cost: [number, number] };
}

export const MoneyRangeSchema = z.object({
  min: z.number().finite().min(0).max(100_000_000),
  max: z.number().finite().min(0).max(100_000_000),
}).refine((value) => value.min <= value.max, 'Minimum must not exceed maximum.');

export const HoursRangeSchema = z.object({
  min: z.number().finite().min(0).max(10_000),
  max: z.number().finite().min(0).max(10_000),
}).refine((value) => value.min <= value.max, 'Minimum hours must not exceed maximum hours.');

export const CreateScopeRequestSchema = z.object({
  simple: z.literal(true).optional(),
  idempotencyKey: z.string().trim().min(8).max(100),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(3000),
  type: z.enum(['new_page', 'new_feature', 'modification', 'removal']),
  affectedTopic: z.string().trim().min(1).max(100),
  affectedTopicLabel: z.string().trim().min(1).max(200),
  proposal: z.object({
    extraHours: HoursRangeSchema,
    extraCost: MoneyRangeSchema,
    currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']),
    typedName: z.string().trim().min(2).max(60),
  }).strict().optional(),
  supersedesId: z.string().trim().min(1).max(80).optional(),
}).strict();

export const PriceScopeRequestSchema = z.object({
  extraHours: HoursRangeSchema,
  extraCost: MoneyRangeSchema,
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']),
}).strict();

export const EditScopeRequestSchema = z.object({
  version: z.number().int().positive(),
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(3000).optional(),
  type: z.enum(['new_page', 'new_feature', 'modification', 'removal']).optional(),
  affectedTopic: z.string().trim().min(1).max(100).optional(),
  affectedTopicLabel: z.string().trim().min(1).max(200).optional(),
  extraHours: HoursRangeSchema.optional(),
  extraCost: MoneyRangeSchema.optional(),
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']).optional(),
}).strict();

export const ApproveScopeSchema = z.object({
  typedName: z.string().trim().min(2).max(60).optional(),
  version: z.number().int().positive(),
}).strict();

export const DeclineScopeSchema = z.object({
  reason: z.string().trim().max(500).optional(),
}).strict();

export const CreateBaselineSchema = z.object({
  typedName: z.string().trim().min(2).max(60),
  estimateVersion: z.number().int().positive().default(1),
  originalEstimate: z.object({
    min: z.number().finite().min(0).max(100_000_000),
    max: z.number().finite().min(0).max(100_000_000),
  }).refine((value) => value.min <= value.max, 'Minimum estimate must not exceed maximum estimate'),
  originalHours: z.object({
    min: z.number().finite().min(0).max(10_000),
    max: z.number().finite().min(0).max(10_000),
  }).refine((value) => value.min <= value.max, 'Minimum hours must not exceed maximum hours'),
  currency: z.enum(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']),
}).strict();

function round(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function normalizeRange(range: { min: number; max: number }): [number, number] {
  return [round(range.min), round(range.max)];
}

export function computeScopeTotals(
  baseline: ScopeBaseline,
  requests: ScopeChangeRequest[],
): ScopeTotals {
  const approved = requests.filter((request) => request.status === 'approved');
  const pending = requests.filter((request) => request.status === 'pending');
  const declined = requests.filter((request) => request.status === 'declined');

  const sumRanges = (
    rows: ScopeChangeRequest[],
    field: 'extraHours' | 'extraCost',
  ): [number, number] =>
    rows.reduce<[number, number]>((sum, request) => {
      const value = request[field];
      if (!value) return sum;
      return [round(sum[0] + value.min), round(sum[1] + value.max)];
    }, [0, 0]);

  const approvedHours = sumRanges(approved, 'extraHours');
  const approvedCost = sumRanges(approved, 'extraCost');
  const pendingRows = pending.filter((request) => request.extraHours && request.extraCost);
  const pendingHours = sumRanges(pendingRows, 'extraHours');
  const pendingCost = sumRanges(pendingRows, 'extraCost');
  const declinedHours = sumRanges(declined, 'extraHours');
  const declinedCost = sumRanges(declined, 'extraCost');

  const originalCost: [number, number] = normalizeRange(baseline.originalEstimate);
  const originalHours: [number, number] = normalizeRange(baseline.originalHours);

  return {
    originalAgreed: { hours: originalHours, cost: originalCost },
    approvedChanges: { hours: approvedHours, cost: approvedCost },
    currentAgreed: {
      hours: [round(originalHours[0] + approvedHours[0]), round(originalHours[1] + approvedHours[1])],
      cost: [round(originalCost[0] + approvedCost[0]), round(originalCost[1] + approvedCost[1])],
    },
    pendingPreview: {
      hours: [round(originalHours[0] + approvedHours[0] + pendingHours[0]), round(originalHours[1] + approvedHours[1] + pendingHours[1])],
      cost: [round(originalCost[0] + approvedCost[0] + pendingCost[0]), round(originalCost[1] + approvedCost[1] + pendingCost[1])],
    },
    declinedExcluded: { hours: declinedHours, cost: declinedCost },
  };
}

export function normalizeTypedName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function typedNameMatches(accountName: string, typedName: string): boolean {
  return normalizeTypedName(accountName) === normalizeTypedName(typedName);
}
