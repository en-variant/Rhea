import { z } from 'zod';
import { buildEstimateReference, referenceTotal, type EstimateReference } from '@/lib/estimate-reference';
import { designContext, resolveProposal, type DesignContext, type StudioProposal } from '@/lib/design-proposal';
import { designScenarioReference } from '@/lib/design-scenario-reference';
import { DESIGN_LEVELS, estimateRows, moneyRange, type DesignLevel } from '@/lib/freelancer-estimate';
import { inspectBrief, type ImportedBrief } from '@/lib/freelancer';
import { decodeBriefArchive } from '@/lib/share';

// Netlify request bodies are limited at the deployment edge. This raw-file
// ceiling leaves ample room for base64 and JSON overhead under a 6 MB limit.
export const MAX_FILE_BYTES = 2 * 1024 * 1024;
export const NETLIFY_REQUEST_BYTES = 6 * 1024 * 1024;
export const MAX_ATTACHMENT_REQUEST_BYTES =
  Math.ceil(MAX_FILE_BYTES / 3) * 4 + 4096;
export const FILE_TYPES = {
  pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
} as const;
export type AttachmentMeta = { kind: 'estimate' | 'design' | 'file' | 'change_request'; title: string; detail: string; mime?: string; size?: number };
export type DesignReference = {
  level: DesignLevel; proposal: StudioProposal; context: DesignContext;
  cost: string; extraCost: string; scenarioCost: string; excludedCount: number;
  enhancements: { label: string; hours: [number, number] }[];
};
export type AttachmentData =
  | { kind: 'file'; base64: string }
  | { kind: 'estimate'; reference: EstimateReference }
  | { kind: 'design'; reference: DesignReference }
  | { kind: 'change_request'; projectId: string; changeRequestId: string; version: number; status: 'pending' | 'approved' | 'declined' | 'withdrawn' };
export const SendAttachmentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('estimate'), projectId: z.string().min(1).max(100) }).strict(),
  z.object({ kind: z.literal('design'), projectId: z.string().min(1).max(100) }).strict(),
  z.object({ kind: z.literal('file'), name: z.string().trim().min(1).max(150), base64: z.string().min(4).max(Math.ceil(MAX_FILE_BYTES / 3) * 4) }).strict(),
]);

export function buildProposalAttachment(record: ImportedBrief, kind: 'estimate' | 'design'): { meta: AttachmentMeta; data: AttachmentData } {
  if (!record.estimate) throw new Error('Save your estimate or design before sending it.');
  const state = decodeBriefArchive(record.encoded);
  const view = inspectBrief(state);
  const estimate = record.estimate;
  const rows = estimateRows(view, state, estimate);
  const currency = estimate.rate?.currency ?? estimate.currency ?? 'INR';
  if (kind === 'estimate') {
    const reference = buildEstimateReference(state.projectType, view, rows, estimate.rate, currency);
    const total = referenceTotal(reference);
    if (!total.priced) throw new Error('Price at least one confirmed decision first.');
    return { meta: { kind, title: 'Project estimate', detail: moneyRange(total.amount,currency) + ' · draft' }, data: { kind, reference } };
  }
  if (state.projectType !== 'website' || !estimate.proposal) throw new Error('Save a website design proposal first.');
  const context = designContext(view);
  const level = estimate.designLevel ?? 0;
  const proposal = resolveProposal(estimate.proposal,level,context);
  const scenario = designScenarioReference(rows,level,estimate.rate,currency,proposal,context);
  return {
    meta: { kind, title: 'Website design proposal', detail: DESIGN_LEVELS[level] + ' · ' + scenario.scenarioCost },
    data: { kind, reference: { level, proposal, context, cost:scenario.cost, extraCost:scenario.extraCost, scenarioCost:scenario.scenarioCost, excludedCount:scenario.basePrice.unestimated.length, enhancements:scenario.extras.map(({label,hours})=>({label,hours})) } },
  };
}
