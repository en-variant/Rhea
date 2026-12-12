import { describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/schemas';
import { createDefaultBlock } from '@/lib/studio/blocks';
import { compareDesignToAnswers } from '@/lib/studio/compare';
import { seedFromAnswers } from '@/lib/studio/seed';

function ans(
  topicId: string,
  choice: Answer['choice'],
  value = 'Selected',
): Answer {
  return {
    itemId: `item_${topicId}`,
    topicId,
    choice,
    value,
    status: 'confirmed',
    at: '2026-12-12T00:00:00.000Z',
  };
}

describe('Studio compareDesignToAnswers', () => {
  it('returns no mismatches for a freshly seeded document when all visual topics are answered', () => {
    const answers = [
      ans('pages', 'A'),
      ans('menu', 'A'),
      ans('contact_form', 'A'),
      ans('blog', 'A'),
      ans('payments_shop', 'A'),
      ans('userAccounts', 'A'),
    ];
    const doc = seedFromAnswers(null, answers);
    expect(compareDesignToAnswers(doc, answers)).toEqual([]);
  });

  it('detects removed contact form, extra shop, and wrong page/blog count', () => {
    const answers = [
      ans('pages', 'B'),
      ans('menu', 'A'),
      ans('contact_form', 'A'),
      ans('blog', 'B'),
      ans('payments_shop', 'A'),
      ans('userAccounts', 'A'),
    ];
    const doc = seedFromAnswers(null, answers);

    // Remove contactForm
    const lastPage = doc.pages[doc.pages.length - 1];
    lastPage.blocks = lastPage.blocks.filter((b) => b.type !== 'contactForm');

    // Add extra shopGrid
    doc.pages[0].blocks.splice(2, 0, createDefaultBlock('shopGrid'));

    // Change blogList count from 3 to 5
    const blog = doc.pages[0].blocks.find((b) => b.type === 'blogList');
    if (blog && blog.type === 'blogList') {
      blog.props.count = 5;
    }

    // Remove one page (5 -> 4)
    doc.pages.pop();

    const mismatches = compareDesignToAnswers(doc, answers);
    expect(mismatches).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ topicId: 'contact_form', kind: 'missing_block' }),
        expect.objectContaining({ topicId: 'payments_shop', kind: 'extra_block' }),
        expect.objectContaining({ topicId: 'blog', kind: 'count_differs' }),
        expect.objectContaining({ topicId: 'pages', kind: 'count_differs' }),
      ]),
    );
  });
});
