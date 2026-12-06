import { z } from 'zod';
import type { ProjectType, Question } from '@/lib/schemas';
import { redact } from './redact';

// Only catalog identifiers go to the server. Never send client request text,
// quote offsets, custom answers, contact details, or user-supplied options.
export const RewordRequestSchema = z.strictObject({
  projectType: z.enum(['website', 'branding']),
  topicId: z.string().regex(/^[a-z][a-z0-9_]{0,63}$/),
});

export function validRewordedText(value: unknown): value is string {
  return typeof value === 'string' && value === value.trim() &&
    value.length >= 5 && value.length <= 300 &&
    !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>]/u.test(value) &&
    /^[^?]+\?$/.test(value) && !/https?:\/\/|www\.|\[email\]|\[phone\]/i.test(value) &&
    redact(value) === value;
}

const RewordResponseSchema = z.strictObject({
  projectType: z.enum(['website', 'branding']),
  topicId: z.string(),
  text: z.string(),
  source: z.enum(['claude', 'fallback']),
});

export function mergeRewordedQuestion(
  base: Question, projectType: ProjectType, response: unknown,
): Question | null {
  const parsed = RewordResponseSchema.safeParse(response);
  if (!parsed.success || parsed.data.source !== 'claude' ||
    parsed.data.projectType !== projectType || parsed.data.topicId !== base.topicId ||
    !validRewordedText(parsed.data.text)) return null;
  return { ...base, text: parsed.data.text };
}
