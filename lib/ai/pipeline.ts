import { AiClientError, aiConfigured, aiModel, chatJson } from './client';
import { reviewQuestions } from './critic';
import { QUESTION_SYSTEM_PROMPT, questionUserPrompt, retryUserPrompt } from './prompts';
import { AiGenerationSchema, type AiQuestion } from './schemas';
import { stripCodeFences, validateQuestions, type DroppedQuestion } from './validate';

export type AiFeatureStatus = 'ok' | 'disabled' | 'unsupported_language' | 'failed';
export interface AiPipelineResult {
  status: AiFeatureStatus;
  questions: AiQuestion[];
  dropped: DroppedQuestion[];
  meta: { model: string | null; ms: number; critic: 'passed' | 'skipped' };
  debug: { raw: string[]; validation: Array<{ questions: AiQuestion[]; dropped: DroppedQuestion[]; schemaError?: string }>; critic: unknown[] };
}

function supportedLanguage(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  return letters.length === 0 || (text.match(/\p{Script=Latin}/gu)?.length ?? 0) / letters.length >= 0.6;
}

function parseModelOutput(raw: string): unknown {
  return JSON.parse(stripCodeFences(raw)) as unknown;
}

export async function generateAiQuestions(input: {
  request: string;
  existingTopics: Array<{ id: string; topic: string; question: string }>;
}): Promise<AiPipelineResult> {
  const startedAt = Date.now();
  const model = aiModel();
  const debug: AiPipelineResult['debug'] = { raw: [], validation: [], critic: [] };
  const empty = (status: AiFeatureStatus, dropped: DroppedQuestion[] = []): AiPipelineResult => ({
    status, questions: [], dropped, meta: { model, ms: Date.now() - startedAt, critic: 'skipped' }, debug,
  });
  if (!supportedLanguage(input.request)) return empty('unsupported_language');
  if (!aiConfigured()) return empty('disabled');

  const user = questionUserPrompt(input);
  let questions: AiQuestion[] = [];
  let dropped: DroppedQuestion[] = [];
  let lastError = '';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const raw = await chatJson({
        system: QUESTION_SYSTEM_PROMPT,
        user: attempt === 0 ? user : retryUserPrompt(user, lastError),
        maxTokens: 4000,
        temperature: 0.35,
      });
      debug.raw.push(raw);
      let value: unknown;
      try { value = parseModelOutput(raw); } catch {
        lastError = 'Invalid JSON';
        debug.validation.push({ questions: [], dropped: [{ index: -1, stage: 'parse', reason: 'invalid_json' }], schemaError: lastError });
        if (attempt === 0) continue;
        return { ...empty('failed'), dropped: [{ index: -1, stage: 'parse', reason: 'invalid_json' }] };
      }
      const parsed = AiGenerationSchema.safeParse(value);
      if (!parsed.success) {
        lastError = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
        debug.validation.push({ questions: [], dropped: [{ index: -1, stage: 'parse', reason: 'schema_invalid' }], schemaError: lastError });
        if (attempt === 0) continue;
        return { ...empty('failed'), dropped: [{ index: -1, stage: 'parse', reason: 'schema_invalid' }] };
      }
      const result = validateQuestions(parsed.data, input.request, input.existingTopics);
      debug.validation.push(result);
      questions = result.questions;
      dropped = result.dropped;
      if (questions.length < 3 && attempt === 0) {
        const rejectedTopics = dropped.map(({ index, reason }) => `${parsed.data.questions[index]?.topic ?? `question ${index + 1}`} (${reason})`);
        lastError = `Only ${questions.length} questions passed validation. Return exactly 5 new, distinct questions with valid ai- prefixed ids and exact quotes, so at least 3 survive validation. Avoid these rejected topics: ${rejectedTopics.join('; ') || 'too few valid questions'}.`;
        continue;
      }
      break;
    } catch (error) {
      if (error instanceof AiClientError && error.code === 'disabled') return empty('disabled');
      const reason = error instanceof AiClientError ? error.code : 'provider_error';
      return { ...empty('failed'), dropped: [{ index: -1, stage: 'generate', reason: error instanceof Error ? `${reason}: ${error.message}` : reason }] };
    }
  }

  if (questions.length < 3) {
    return { ...empty('failed', dropped.length ? dropped : [{ index: -1, stage: 'validate', reason: 'fewer_than_three_valid_questions' }]), debug };
  }
  let critic: 'passed' | 'skipped' = 'skipped';
  try {
    const verdicts = await reviewQuestions(input.request, input.existingTopics, questions);
    debug.critic.push(...verdicts);
    const verdictById = new Map(verdicts.map((row) => [row.id, row]));
    questions = questions.filter((question, index) => {
      const verdict = verdictById.get(question.id);
      if (verdict?.verdict === 'pass') return true;
      dropped.push({ index, stage: 'critic', reason: verdict?.reasons.join(',') || 'critic_no_pass' });
      return false;
    });
    critic = 'passed';
  } catch {
    critic = 'skipped';
  }
  if (questions.length < 3) {
    return { status: 'failed', questions: [], dropped, meta: { model, ms: Date.now() - startedAt, critic }, debug };
  }
  return { status: 'ok', questions: questions.slice(0, 5), dropped, meta: { model, ms: Date.now() - startedAt, critic }, debug };
}

