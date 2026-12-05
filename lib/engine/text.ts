import type { Question } from '@/lib/schemas';

/**
 * Formats prioritised open questions for copying as an email, chat message, or plain numbered list.
 */
export function questionsToText(
  questions: Question[],
  format: 'email' | 'chat' | 'list'
): string {
  if (questions.length === 0) {
    return 'All key details are confirmed — no open questions right now.';
  }

  if (format === 'email') {
    const blocks = questions.map((q, idx) => {
      const [optA, optB] = q.options;
      return [
        `${idx + 1}. ${q.text}`,
        `   - Option A: ${optA.title} (${optA.time}; ${optA.cost})`,
        `   - Option B: ${optB.title} (${optB.time}; ${optB.cost})`,
        `   - Or share your own preference.`,
      ].join('\n');
    });

    return [
      'Hi there,',
      '',
      'Thanks for sending over your project note! Before I share an accurate timeline and quote, could you confirm a few quick points?',
      '',
      ...blocks,
      '',
      'Note: The cost notes above are relative indications only — we will agree on the final price together once these are clear.',
      '',
      'Best regards,',
    ].join('\n');
  }

  if (format === 'chat') {
    const lines = questions.map((q, idx) => {
      const [optA, optB] = q.options;
      return `${idx + 1}) ${q.text}\n   A: ${optA.title}\n   B: ${optB.title}`;
    });

    return [
      'Hey! Quick questions so I do not guess anything on your project:',
      '',
      ...lines,
      '',
      'Feel free to pick A, B, or type your own!',
    ].join('\n');
  }

  // 'list'
  return questions
    .map((q, idx) => {
      const [optA, optB] = q.options;
      return `${idx + 1}. ${q.text} [A: ${optA.title} | B: ${optB.title}]`;
    })
    .join('\n');
}
