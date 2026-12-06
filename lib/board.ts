import type { Analysis, Answer, BoardSocket } from '@/lib/schemas';

export function deriveBoard(analysis: Analysis, answers: Answer[]): BoardSocket[] {
  const answerByTopic = new Map(answers.map((answer) => [answer.topicId, answer]));

  return analysis.items.map((item) => {
    const answer = answerByTopic.get(item.topicId);

    if (item.label === 'confirmed' || answer?.status === 'confirmed') {
      return { topicId: item.topicId, topic: item.topic, state: 'snapped' };
    }

    if (item.label === 'unclear' || answer?.status === 'suggested') {
      return { topicId: item.topicId, topic: item.topic, state: 'half' };
    }

    return { topicId: item.topicId, topic: item.topic, state: 'empty' };
  });
}
