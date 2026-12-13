import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';
import { DesignDocSchema } from '@/lib/studio/schema';

const answerSchema = z.object({
  itemId: z.string(), topicId: z.string(), choice: z.enum(['A', 'B', 'C', 'custom', 'suggested']),
  value: z.string(), status: z.enum(['confirmed', 'suggested']), at: z.string(),
});
const aiAnswerSchema = answerSchema.extend({
  choice: z.enum(['A', 'B', 'C', 'custom']), status: z.literal('confirmed'), origin: z.literal('ai'),
  snapshot: z.object({ topic: z.string(), question: z.string(), optionTitle: z.string(), quote: z.string() }),
});
const changeRequestSchema = z.object({
  id: z.string(), title: z.string(), description: z.string(), topicId: z.string().optional(), impact: z.string(),
  status: z.enum(['proposed', 'agreed', 'declined']),
  clientAgreed: z.object({ name: z.string(), at: z.string() }).optional(),
  freelancerAgreed: z.object({ name: z.string(), at: z.string() }).optional(), at: z.string(),
});
const decisionLogSchema = z.object({
  topicId: z.string(), from: z.enum(['confirmed', 'half', 'empty']), to: z.enum(['confirmed', 'half', 'empty']),
  source: z.enum(['client', 'custom', 'accepted-suggestion']), at: z.string(), origin: z.literal('ai').optional(),
});
const shareV1Schema = z.object({
  v: z.literal(1), projectType: z.enum(['website', 'branding']), text: z.string().max(8000),
  answers: z.array(answerSchema).max(100).default([]), briefEdits: z.record(z.string(), z.string()).default({}),
  changeRequests: z.array(changeRequestSchema).max(100).default([]),
});
const shareV2Schema = z.object({
  v: z.literal(2), projectType: z.enum(['website', 'branding']), text: z.string().max(8000),
  answers: z.array(answerSchema).max(100), briefEdits: z.record(z.string(), z.string()),
  changeRequests: z.array(changeRequestSchema).max(100), decisionLog: z.array(decisionLogSchema).max(500),
});
const shareV3Schema = z.object({
  v: z.literal(3), projectType: z.enum(['website', 'branding']), text: z.string().max(8000),
  answers: z.array(answerSchema).max(100), aiAnswers: z.array(aiAnswerSchema).max(20),
  briefEdits: z.record(z.string(), z.string()), changeRequests: z.array(changeRequestSchema).max(100),
  decisionLog: z.array(decisionLogSchema).max(500),
});
const shareV4Schema = shareV3Schema.extend({
  v: z.literal(4),
  design: DesignDocSchema.optional(),
});

const shareSchema = z.discriminatedUnion('v', [
  shareV1Schema,
  shareV2Schema,
  shareV3Schema,
  shareV4Schema,
]);

export type ShareStateV3 = z.infer<typeof shareV3Schema>;
export type ShareStateV4 = z.infer<typeof shareV4Schema>;
export type EncodableShareState = ShareStateV3 | ShareStateV4;
export type DecodedShareState = ShareStateV3 | ShareStateV4;

export function encodeShareState(state: EncodableShareState): string {
  const schema = state.v === 4 ? shareV4Schema : shareV3Schema;
  const sanitized =
    state.v === 4 && state.design
      ? { ...state, design: { ...state.design, photos: undefined } }
      : state;
  return compressToEncodedURIComponent(JSON.stringify(schema.parse(sanitized)));
}

export function decodeShareState(encoded: string): DecodedShareState {
  if (!encoded || encoded.length > 6000) {
    throw new Error('This share link is too long or incomplete.');
  }
  return decodeBriefArchive(encoded);
}

export const MAX_BRIEF_ARCHIVE_LENGTH = 120_000;

export function decodeBriefArchive(encoded: string): DecodedShareState {
  if (!encoded || encoded.length > MAX_BRIEF_ARCHIVE_LENGTH) throw new Error('Brief archive is too large or incomplete.');
  const decoded = decompressFromEncodedURIComponent(encoded);
  if (!decoded || decoded.length > 500_000) throw new Error('Brief archive could not be read.');
  return parseBriefSnapshot(JSON.parse(decoded));
}

export function parseBriefSnapshot(value: unknown): DecodedShareState {
  const parsed = shareSchema.parse(value);
  if (parsed.v === 1) return { ...parsed, v: 3, aiAnswers: [], decisionLog: [] };
  if (parsed.v === 2) {
    return {
      ...parsed,
      v: 3,
      aiAnswers: [],
      answers: parsed.answers.filter(
        (answer) => !('origin' in answer && answer.origin === 'ai'),
      ),
    };
  }
  return parsed;
}
