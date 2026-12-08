import { CriticSchema } from './schemas';
import type { AiQuestion, CriticResult } from './schemas';
import { chatJson } from './client';
import { CRITIC_SYSTEM_PROMPT, criticUserPrompt } from './prompts';

export async function reviewQuestions(request: string, existingTopics: Array<{ id: string; topic: string; question: string }>, questions: AiQuestion[]): Promise<CriticResult[]> {
  if (questions.length === 0) return [];
  const raw = await chatJson({
    system: CRITIC_SYSTEM_PROMPT,
    user: criticUserPrompt({ request, existingTopics, questions }),
    maxTokens: 1400,
    temperature: 0,
  });
  const parsedJson: unknown = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim());
  const rows = Array.isArray(parsedJson) ? parsedJson : parsedJson && typeof parsedJson === 'object' ? (parsedJson as { results?: unknown }).results : undefined;
  return CriticSchema.parse(rows);
}
