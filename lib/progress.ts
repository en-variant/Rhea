import type { Answer } from '@/lib/schemas';

export interface DecisionProgress {
  total: number;
  done: number;
  doneTopicIds: string[];
}

export function getDecisionProgress(
  sessionTopicIds: string[],
  answers: Answer[],
  deferredTopicIds: string[],
): DecisionProgress {
  const sessionTopics = new Set(sessionTopicIds);
  const doneTopics = new Set([
    ...answers
      .filter((answer) => answer.status === 'confirmed' && sessionTopics.has(answer.topicId))
      .map((answer) => answer.topicId),
    ...deferredTopicIds.filter((topicId) => sessionTopics.has(topicId)),
  ]);

  return {
    total: sessionTopicIds.length,
    done: doneTopics.size,
    doneTopicIds: [...doneTopics],
  };
}
