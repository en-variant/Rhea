import { AiQuestionSchema, type AiQuestion } from './schemas';

export type ValidationReason = 'schema_invalid' | 'quote_ungrounded' | 'quote_stopword' | 'unsafe_number' | 'currency' | 'unsafe_claim' | 'markup' | 'overlapping_options' | 'duplicate_existing' | 'duplicate_candidate' | 'invalid_id';
export interface DroppedQuestion { index: number; stage: string; reason: string }
export interface ValidationResult { questions: AiQuestion[]; dropped: DroppedQuestion[]; schemaError?: string }

const STOPWORDS = new Set(('a an and are as at be been being but by can could did do does for from had has have he her hers him his how i if in into is it its may me might my no nor not of on or our ours she should so than that the their theirs them then there these they this those through to too under up us was we were what when where which who will with would you your yours need want website business client project make').split(' '));
const MONEY_OR_DURATION = /(?:\b\d[\d,.]*\s*(?:%|hours?|hrs?|days?|weeks?|months?|years?)\b|\b(?:hours?|hrs?|days?|weeks?|months?|years?)\s*\d|\d[\d,.]*\s*%|\b(?:rs\.?|inr|usd|eur|lakh|lakhs|dollars?|rupees?|pounds?|yen)\b|\b(?:hours?|hrs?|days?|weeks?)\b|[$€£₹])/i;
const UNSAFE_CLAIM = /\b(?:guarantee|always)\b/i;
const MARKUP = /<|\bhttp|\bwww\.|\[[^\]]+\]\([^)]*\)|`[^`\n]+`|(?:^|\s)#{1,6}\s|(?:^|\n)\s*(?:[-*+]\s+|\d+\.\s+)|(?:^|\s)>|(?:\*[^*\n]+\*|_[^_\n]+_|~~[^~\n]+~~)/m;

export function normalized(value: string): string {
  return value.normalize('NFKC').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en');
}
export function tokens(value: string): Set<string> {
  return new Set((normalized(value).match(/[a-z0-9]+/g) ?? []).filter((token) => token.length > 1 && !STOPWORDS.has(token)));
}
export function jaccard(left: Set<string>, right: Set<string>): number {
  if (!left.size || !right.size) return 0;
  const intersection = [...left].filter((token) => right.has(token)).length;
  return intersection / (left.size + right.size - intersection);
}
function overlap(left: string, right: string, threshold: number): boolean {
  return jaccard(tokens(left), tokens(right)) >= threshold;
}
function isLatinSupported(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (!letters.length) return true;
  const latin = text.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return latin / letters.length >= 0.6;
}
function quoteIsGrounded(quote: string, request: string): boolean {
  const q = normalized(quote);
  return q.length >= 3 && normalized(request).includes(q);
}
function includesNonStopword(quote: string): boolean {
  const quoteTokens = (normalized(quote).match(/[a-z0-9]+/g) ?? []);
  return quoteTokens.some((token) => !STOPWORDS.has(token));
}
function hasUnsafeText(question: AiQuestion): ValidationReason | null {
  const text = JSON.stringify(question);
  if (MONEY_OR_DURATION.test(text)) return /[$€£₹]|\b(?:rs\.?|inr|usd|eur|lakh|lakhs|dollars?|rupees?|pounds?|yen)\b/i.test(text) ? 'currency' : 'unsafe_number';
  if (UNSAFE_CLAIM.test(text)) return 'unsafe_claim';
  if (MARKUP.test(text)) return 'markup';
  return null;
}

export function stripCodeFences(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const objIdx = cleaned.indexOf('{');
  const arrIdx = cleaned.indexOf('[');
  if (objIdx === -1 && arrIdx === -1) return cleaned;
  const start =
    objIdx !== -1 && (arrIdx === -1 || objIdx < arrIdx) ? objIdx : arrIdx;
  const closeChar = start === objIdx ? '}' : ']';
  const end = cleaned.lastIndexOf(closeChar);
  if (end > start) {
    return cleaned.slice(start, end + 1);
  }
  return cleaned;
}

export function validateQuestions(raw: unknown, request: string, existingTopics: Array<{ id: string; topic: string; question: string }>): ValidationResult {
  const candidateList: unknown[] | null = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { questions?: unknown }).questions)
      ? (raw as { questions: unknown[] }).questions
      : null;

  if (!candidateList || candidateList.length === 0) {
    return { questions: [], dropped: [], schemaError: 'Expected a non-empty questions array or { questions: [...] } object.' };
  }
  if (!isLatinSupported(request)) {
    return { questions: [], dropped: candidateList.map((_, index) => ({ index, stage: 'validate', reason: 'unsupported_language' })) };
  }

  const questions: AiQuestion[] = [];
  const dropped: DroppedQuestion[] = [];
  const schemaErrors: string[] = [];
  const ids = new Set<string>();
  const existing = existingTopics.map(({ id, topic, question }) => ({ id, text: `${topic} ${question}` }));
  candidateList.slice(0, 8).forEach((entry, index) => {
    const parsedItem = AiQuestionSchema.safeParse(entry);
    if (!parsedItem.success) {
      schemaErrors.push(`questions.${index}: ${parsedItem.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
      dropped.push({ index, stage: 'validate', reason: 'schema_invalid' });
      return;
    }
    const question = parsedItem.data;
    let reason: ValidationReason | null = null;
    if (!question.id.startsWith('ai-') || ids.has(question.id)) reason = question.id.startsWith('ai-') ? 'duplicate_candidate' : 'invalid_id';
    ids.add(question.id);
    if (!reason && !quoteIsGrounded(question.basis.quote, request)) reason = 'quote_ungrounded';
    if (!reason && !includesNonStopword(question.basis.quote)) reason = 'quote_stopword';
    if (!reason) reason = hasUnsafeText(question);
    const [a, b] = question.options;
    if (!reason && (normalized(a.title) === normalized(b.title) || overlap(`${a.title} ${a.plain} ${a.whatChanges}`, `${b.title} ${b.plain} ${b.whatChanges}`, 0.8))) reason = 'overlapping_options';
    if (!reason && existing.some(({ text }) => overlap(`${question.topic} ${question.question}`, text, 0.5))) reason = 'duplicate_existing';
    if (!reason && questions.some((other) => overlap(`${question.topic} ${question.question}`, `${other.topic} ${other.question}`, 0.5))) reason = 'duplicate_candidate';
    if (reason) dropped.push({ index, stage: 'validate', reason });
    else questions.push(question);
  });
  return {
    questions,
    dropped,
    ...(schemaErrors.length > 0 ? { schemaError: schemaErrors.join(' | ') } : {}),
  };
}
