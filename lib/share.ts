import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { z } from 'zod';

const answerSchema = z.object({
  itemId: z.string(),
  topicId: z.string(),
  choice: z.enum(['A', 'B', 'C', 'custom', 'suggested']),
  value: z.string(),
  status: z.enum(['confirmed', 'suggested']),
  at: z.string(),
});

const changeRequestSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  topicId: z.string().optional(),
  impact: z.string(),
  status: z.enum(['proposed', 'agreed', 'declined']),
  clientAgreed: z.object({ name: z.string(), at: z.string() }).optional(),
  freelancerAgreed: z.object({ name: z.string(), at: z.string() }).optional(),
  at: z.string(),
});

const shareSchema = z.object({
  v: z.literal(1),
  projectType: z.enum(['website', 'branding']),
  text: z.string().max(8000),
  answers: z.array(answerSchema).max(100),
  briefEdits: z.record(z.string(), z.string()),
  changeRequests: z.array(changeRequestSchema).max(100),
});

export type EncodableShareState = z.infer<typeof shareSchema>;

export function encodeShareState(state: EncodableShareState): string {
  const parsed = shareSchema.parse(state);
  return compressToEncodedURIComponent(JSON.stringify(parsed));
}

export function decodeShareState(encoded: string): EncodableShareState {
  if (!encoded || encoded.length > 6000) throw new Error('This share link is too long or incomplete.');
  const decoded = decompressFromEncodedURIComponent(encoded);
  if (!decoded) throw new Error('This share link could not be read.');
  return shareSchema.parse(JSON.parse(decoded));
}
