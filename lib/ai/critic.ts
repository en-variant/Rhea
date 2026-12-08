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
  const candidateRows = Array.isArray(parsedJson) ? parsedJson : parsedJson && typeof parsedJson === 'object' ? (parsedJson as { results?: unknown }).results : undefined;
  const rows = Array.isArray(candidateRows) ? candidateRows.map((row) =>
    row && typeof row === 'object' && !Array.isArray(row) && typeof (row as { note?: unknown }).note === 'string'
      ? { ...row, note: (row as { note: string }).note.slice(0, 100) }
      : row
  ) : candidateRows;
  return CriticSchema.parse(rows);
}
