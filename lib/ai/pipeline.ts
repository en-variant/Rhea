import { AiClientError, aiConfigured, aiModel, chatJson } from './client';
import { reviewQuestions } from './critic';
import { QUESTION_SYSTEM_PROMPT, questionUserPrompt, retryUserPrompt } from './prompts';
import { type AiQuestion } from './schemas';
import { stripCodeFences, validateQuestions, type DroppedQuestion } from './validate';

export type AiFeatureStatus = 'ok' | 'disabled' | 'unsupported_language' | 'failed';
export type AiStageReason =
  | 'ok'
  | 'disabled'
  | 'no_consent'
  | 'unsupported_language'
  | `provider_http_${number}`
  | 'provider_timeout'
  | 'parse_failed'
  | 'schema_failed'
  | 'all_dropped';

export interface AiPipelineResult {
  status: AiFeatureStatus;
  stageReason: AiStageReason;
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
  const empty = (
    status: AiFeatureStatus,
    stageReason: AiStageReason,
    dropped: DroppedQuestion[] = [],
  ): AiPipelineResult => ({
    status,
    stageReason,
    questions: [],
    dropped,
    meta: { model, ms: Date.now() - startedAt, critic: 'skipped' },
    debug,
  });
  if (!supportedLanguage(input.request)) return empty('unsupported_language');
  if (!aiConfigured()) return empty('disabled');

  const user = questionUserPrompt(input);
  let questions: AiQuestion[] = [];
  let dropped: DroppedQuestion[] = [];
  let lastError = '';
  let lastFailReason: AiStageReason = 'all_dropped';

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
      try {
        value = parseModelOutput(raw);
      } catch {
        lastError = 'Invalid JSON. Return a valid JSON object {"questions":[...]}.';
        lastFailReason = 'parse_failed';
        debug.validation.push({
          questions: [],
          dropped: [{ index: -1, stage: 'parse', reason: 'invalid_json' }],
          schemaError: lastError,
        });
        if (attempt === 0) continue;
        return empty('failed', 'parse_failed', [
          { index: -1, stage: 'parse', reason: 'invalid_json' },
        ]);
      }

      const result = validateQuestions(value, input.request, input.existingTopics);
      debug.validation.push(result);
      questions = result.questions;
      dropped = result.dropped;

      if (questions.length === 0 && result.schemaError) {
        lastError = result.schemaError;
        lastFailReason = 'schema_failed';
        if (attempt === 0) continue;
        return empty('failed', 'schema_failed', dropped);
      }

      if (questions.length < 3 && attempt === 0) {
        const rejectedTopics = dropped.map(
          ({ index, reason }) => `question ${index + 1} (${reason})`,
        );
        lastError = `Only ${questions.length} questions passed validation. Return 5 new, distinct questions with valid ai- prefixed ids and exact quotes. Avoid: ${rejectedTopics.join('; ') || 'too few valid questions'}.`;
        lastFailReason = 'all_dropped';
        continue;
      }
      break;
    } catch (error) {
      if (error instanceof AiClientError && error.code === 'disabled') {
        return empty('disabled', 'disabled');
      }
      const stageReason: AiStageReason =
        error instanceof AiClientError && error.code === 'timeout'
          ? 'provider_timeout'
          : error instanceof AiClientError && error.statusCode
            ? `provider_http_${error.statusCode}`
            : 'provider_http_500';
      const reason = error instanceof AiClientError ? error.code : 'provider_error';
      return { ...empty('failed'), dropped: [{ index: -1, stage: 'generate', reason: error instanceof Error ? `${reason}: ${error.message}` : reason }] };
    }
  }

  if (questions.length < 3) {
    return empty(
      'failed',
      lastFailReason,
      dropped.length ? dropped : [{ index: -1, stage: 'validate', reason: 'fewer_than_three_valid_questions' }],
    );
  }
5 conflicting files
route.ts
app/api/ai/questions/route.ts
AppHeader.tsx
components/AppHeader.tsx
StepBrief.tsx
components/steps/StepBrief.tsx
StepReview.tsx
components/steps/StepReview.tsx
pipeline.ts
lib/ai/pipeline.ts
components/steps/StepReview.tsx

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
    return { status: 'failed', stageReason: 'all_dropped', questions: [], dropped, meta: { model, ms: Date.now() - startedAt, critic }, debug };
  }
  return { status: 'ok', stageReason: 'ok', questions: questions.slice(0, 5), dropped, meta: { model, ms: Date.now() - startedAt, critic }, debug };
}

