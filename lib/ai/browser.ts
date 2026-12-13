'use client';

import { getTopicsForProject } from '@/lib/engine';
import type { Analysis, Question } from '@/lib/schemas';
import type { AiQuestionSource, AiQuestionStatus } from '@/lib/store';

export interface FetchAiQuestionsResult {
  status: AiQuestionStatus;
  questions: Question[];
  source: AiQuestionSource | null;
  message: string | null;
}

interface AiQuestionsResponse {
  status?: string;
  questions?: Question[];
  source?: string;
  message?: string;
  error?: string;
}

const MINIMUM_LOADING_MS = 500;

async function keepLoadingVisible(startedAt: number, signal?: AbortSignal): Promise<void> {
  const remaining = MINIMUM_LOADING_MS - (Date.now() - startedAt);
  if (remaining <= 0 || signal?.aborted) return;

  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, remaining);
    const onAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      resolve();
    };
    if (signal?.aborted) onAbort();
    else signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function failure(message: string): FetchAiQuestionsResult {
  return { status: 'failed', questions: [], source: null, message };
}

export async function fetchAiQuestions(analysis: Analysis, requestHash: string, signal?: AbortSignal): Promise<FetchAiQuestionsResult> {
  const startedAt = Date.now();
  try {
    const response = await fetch('/api/ai/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: analysis.text,
        projectType: analysis.projectType,
        requestHash,
        existingTopics: getTopicsForProject(analysis.projectType).map(({ id, topic, question }) => ({ id, topic, question })),
      }),
      signal,
    });
    const data = await response.json() as AiQuestionsResponse;
    await keepLoadingVisible(startedAt, signal);

    if (data.status === 'disabled') {
      return { status: 'disabled', questions: [], source: null, message: data.message ?? 'AI questions are unavailable right now.' };
    }
    if (!response.ok || data.status === 'failed' || data.status === 'unsupported_language') {
      return failure(data.message ?? data.error ?? 'The question service could not prepare suggestions. Please retry.');
    }
    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      return failure(data.message ?? 'The question service did not return usable suggestions. Please retry.');
    }
    return {
      status: 'ready',
      questions: data.questions,
      source: data.source === 'fallback' ? 'fallback' : 'ai',
      message: data.message ?? null,
    };
  } catch (error) {
    await keepLoadingVisible(startedAt, signal);
    if (signal?.aborted) return failure('The question request was cancelled.');
    return failure(error instanceof Error && error.message
      ? 'Could not reach the question service. Check your connection and retry.'
      : 'The question service could not prepare suggestions. Please retry.');
  }
}
