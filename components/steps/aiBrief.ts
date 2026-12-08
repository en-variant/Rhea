import type { Answer, Brief, BriefSection, Question } from '@/lib/schemas';

export function appendOpenedAiBriefSections(
  brief: Brief,
  openedTopicIds: string[],
  questions: Question[],
  answers: Answer[],
): Brief {
  const sections: BriefSection[] = openedTopicIds.map((topicId) => {
    const question = questions.find((entry) => entry.topicId === topicId);
    const answer = answers.find((entry) =>
      entry.topicId === topicId && entry.status === 'confirmed' && entry.origin === 'ai'
    );
    const topic = answer?.snapshot?.topic ?? question?.topic ??
      question?.topicId.replace(/^ai-/, '').replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) ??
      'Business question';
    return {
      topicId,
      topic,
      value: answer?.snapshot?.optionTitle ?? null,
      source: answer ? 'answer' : 'tbc',
      origin: 'ai',
      receiptQuote: answer?.snapshot?.quote ?? question?.basis?.quote,
    };
  });
  return { ...brief, sections: [...brief.sections, ...sections] };
}
