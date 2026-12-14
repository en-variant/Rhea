import { describe, expect, it } from 'vitest';
import { CreateProposalSchema } from './schema';

describe('CreateProposalSchema portfolio links', () => {
  const proposal = {
    jobId: 'job_12345',
    price: 25000,
    currency: 'INR',
    timeline: '2-4 weeks',
    message: 'I can build this website and deliver the complete responsive project.',
  };

  it('adds HTTPS to a saved portfolio link without a URL scheme', () => {
    const result = CreateProposalSchema.safeParse({
      ...proposal,
      portfolioLinks: ['www.portfolio.example/work'],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.portfolioLinks).toEqual(['https://www.portfolio.example/work']);
    }
  });

  it('rejects malformed links while allowing a proposal without them', () => {
    expect(CreateProposalSchema.safeParse({
      ...proposal,
      portfolioLinks: ['not a url'],
    }).success).toBe(false);
    expect(CreateProposalSchema.safeParse({
      ...proposal,
      portfolioLinks: [],
    }).success).toBe(true);
  });
});
