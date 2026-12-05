import { describe, expect, it } from 'vitest';
import website from '@/data/website.json';
import { differenceHours, formatEstimate, summarizeChosenEstimates, validateRate } from '@/lib/cost';
import { WebsiteChecklistSchema } from '@/lib/schemas';

const topics = WebsiteChecklistSchema.parse(website);

describe('option estimates', () => {
  it('calculates positive, negative, zero, rounded and missing differences', () => {
    expect(differenceHours([1, 3], [3, 6])).toEqual({ low: 2, high: 3 });
    expect(differenceHours([3, 6], [1, 3])).toEqual({ low: -3, high: -2 });
    expect(differenceHours([0, 2], [0, 2])).toEqual({ low: 0, high: 0 });
    expect(differenceHours([1.123, 2.678], [2.229, 4.001])).toEqual({ low: 1.11, high: 1.32 });
    expect(differenceHours(undefined, [1, 2])).toBeNull();
  });

  it('formats the given rate in INR and USD', () => {
    expect(formatEstimate([1, 3], { currency: 'INR', hourly: 1000 })).toContain('₹1,000');
    expect(formatEstimate([1, 3], { currency: 'USD', hourly: 10 })).toContain('$10.00');
  });

  it('rejects invalid and excessive freelancer rates', () => {
    expect(validateRate({ currency: 'USD', hourly: 0 })).toContain('greater than 0');
    expect(validateRate({ currency: 'INR', hourly: 100_001 })).toContain('no more than');
    expect(validateRate({ currency: 'USD', hourly: 10 })).toBeNull();
  });

  it('sums only confirmed chosen options with an estimate and hides fewer than two', () => {
    const answer = (topicId: string, choice: 'A' | 'B' | 'C', status: 'confirmed' | 'suggested' = 'confirmed') => ({
      itemId: topicId, topicId, choice, value: 'Example', status, at: '2026-01-01T00:00:00.000Z',
    });
    expect(summarizeChosenEstimates(topics, [answer('menu', 'A')])).toBeNull();
    expect(summarizeChosenEstimates(topics, [answer('menu', 'A'), answer('pages', 'B', 'suggested')])).toBeNull();
    expect(summarizeChosenEstimates(topics, [answer('menu', 'A'), answer('pages', 'B')])).toContain('Estimated effort for the decisions made:');
  });
});
