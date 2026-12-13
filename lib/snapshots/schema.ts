import { createHash } from 'node:crypto';
import { z } from 'zod';

export const MAX_SNAPSHOT_STATE_BYTES = 200 * 1024;
export const MAX_SNAPSHOTS_PER_USER = 50;

export const BriefSnapshotStateSchema = z
  .object({
    projectType: z.enum(['website', 'branding']),
    text: z.string().min(1).max(8000),
    analysisItems: z
      .array(
        z
          .object({
            id: z.string(),
            topicId: z.string(),
            label: z.enum(['confirmed', 'unclear', 'missing']),
            quote: z
              .object({
                start: z.number(),
                end: z.number(),
                text: z.string(),
              })
              .optional(),
          })
          .passthrough(),
      )
      .default([]),
    answers: z.array(z.record(z.string(), z.unknown())).default([]),
    editedBriefValues: z.record(z.string(), z.string()).default({}),
    changeRequests: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
    decisionLog: z.array(z.record(z.string(), z.unknown())).max(500).optional(),
    design: z.record(z.string(), z.unknown()).nullable().default(null),
  })
  .strict();

export type BriefSnapshotState = z.infer<typeof BriefSnapshotStateSchema>;

export const CreateSnapshotInputSchema = z
  .object({
    briefKey: z.string().min(1).max(80),
    title: z.string().min(1).max(120),
    isPublic: z.boolean().optional().default(false),
    state: BriefSnapshotStateSchema,
  })
  .strict();

export type CreateSnapshotInput = z.infer<typeof CreateSnapshotInputSchema>;

export interface BriefSnapshotSummary {
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  pagesCount: number;
  sectionsCount: number;
  photosCount: number;
}

export interface BriefSnapshotRecord {
  id: string;
  ownerUserId: string;
  briefKey: string;
  version: number;
  hash: string;
  title: string;
  isPublic: boolean;
  summary: BriefSnapshotSummary;
  state: BriefSnapshotState;
  createdAt: string;
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortKeysDeep(record[key]);
    }
    return sorted;
  }
  return value;
}

export function canonicalSnapshotHash(state: BriefSnapshotState): string {
  const canonical = JSON.stringify(sortKeysDeep(state));
  return createHash('sha256').update(canonical).digest('hex');
}

export function summarizeSnapshotState(
  state: BriefSnapshotState,
): BriefSnapshotSummary {
  const confirmedCount = state.analysisItems.filter(
    (i) => i.label === 'confirmed',
  ).length;
  const unclearCount = state.analysisItems.filter(
    (i) => i.label === 'unclear',
  ).length;
  const missingCount = state.analysisItems.filter(
    (i) => i.label === 'missing',
  ).length;
  const pages = Array.isArray(state.design?.pages)
    ? (state.design.pages as Array<{ blocks?: unknown[] }>)
    : [];
  const sectionsCount = pages.reduce(
    (acc, p) => acc + (Array.isArray(p.blocks) ? p.blocks.length : 0),
    0,
  );
  const photos = Array.isArray(state.design?.photos) ? state.design.photos : [];

  return {
    confirmedCount,
    unclearCount,
    missingCount,
    pagesCount: pages.length,
    sectionsCount,
    photosCount: photos.length,
  };
}

export function diffSnapshotStates(
  prev: BriefSnapshotState,
  next: BriefSnapshotState,
): string[] {
  const changes: string[] = [];
  if (prev.text !== next.text) {
    changes.push('Original request text updated.');
  }
  if (JSON.stringify(prev.answers) !== JSON.stringify(next.answers)) {
    changes.push('Client answers updated.');
  }
  if (
    JSON.stringify(prev.editedBriefValues) !==
    JSON.stringify(next.editedBriefValues)
  ) {
    changes.push('Brief wording edited.');
  }
  if (JSON.stringify(prev.design) !== JSON.stringify(next.design)) {
    changes.push('Visual layout or colours updated.');
  }
  if (changes.length === 0) {
    changes.push('No content changes from previous version.');
  }
  return changes;
}
