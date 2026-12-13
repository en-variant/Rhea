import type { Answer } from '@/lib/schemas';

export type SampleFixtureId = 'empty' | 'typical' | 'full';

export function isStudioTestEnabled(): boolean {
  return (
    process.env.NODE_ENV !== 'production' ||
    process.env.NEXT_PUBLIC_STUDIO_TEST === 'true'
  );
}

function mk(
  topicId: string,
  choice: Answer['choice'],
  value: string,
): Answer {
  return {
    itemId: `sample_${topicId}`,
    topicId,
    choice,
    value,
    status: 'confirmed',
    at: '2026-12-12T00:00:00.000Z',
  };
}

export const STUDIO_SAMPLE_FIXTURES: Record<SampleFixtureId, Answer[]> = {
  empty: [],
  typical: [
    mk('pages', 'A', 'One scrolling page'),
    mk('menu', 'A', 'Simple navigation'),
    mk('contact_form', 'A', 'Basic contact form'),
    mk('visual_style', 'A', 'Clean and minimal (plenty of whitespace, crisp typography)'),
  ],
  full: [
    mk('pages', 'B', 'Five pages'),
    mk('menu', 'B', 'Navigation with a dropdown'),
    mk('contact_form', 'B', 'Detailed contact form'),
    mk('blog', 'C', 'Categories and search'),
    mk('payments_shop', 'C', 'Full cart and checkout'),
    mk('userAccounts', 'B', 'Yes, visitors create accounts'),
    mk('visual_style', 'B', 'Bold and expressive (strong colours, custom graphics, motion)'),
  ],
};
