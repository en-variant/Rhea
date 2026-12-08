'use client';

import { getTopicsForProject } from '@/lib/engine';
import type { Analysis, Question } from '@/lib/schemas';
import type { AiQuestionStatus } from '@/lib/store';

export async function fetchAiQuestions(analysis: Analysis, requestHash: string, signal?: AbortSignal): Promise<{ status: AiQuestionStatus; questions: Question[] }> {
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
    const data = await response.json() as { status?: string; questions?: Question[] };
    if (!response.ok || data.status === 'failed') return { status: 'failed', questions: [] };
    if (data.status === 'disabled') return { status: 'disabled', questions: [] };
    return { status: 'ready', questions: data.questions ?? [] };
  } catch {
    return { status: 'failed', questions: [] };
  }
}
