import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { calcEstimateRange } from '@/lib/estimate/calc';
import { formatEstimateLine } from '@/lib/estimate/format';
import {
  _resetFreelancersMemoryForTest,
  listPublicFreelancerProfiles,
  upsertFreelancerProfile,
} from '@/lib/freelancers/repo';
import { FreelancerProfileInputSchema } from '@/lib/freelancers/schema';

describe('Spec 5 G: Freelancer profiles, estimate engine, and directory', () => {
  const originalMongo = process.env.MONGODB_URI;

  beforeEach(() => {
    delete process.env.MONGODB_URI;
    _resetFreelancersMemoryForTest();
  });

  afterEach(() => {
    if (originalMongo !== undefined) process.env.MONGODB_URI = originalMongo;
  });

  it('validates FreelancerProfileInputSchema boundaries and rejects invalid fields', () => {
    const valid = FreelancerProfileInputSchema.safeParse({
      displayName: 'Alex Rivera',
      headline: 'Cafe & hospitality web designer',
      bio: 'Clean sites for local businesses.',
      industries: ['Hospitality & Food'],
      services: ['Full Website'],
      hourlyRate: 75,
      currency: 'USD',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    });
    expect(valid.success).toBe(true);

    // Rate below 5 rejected
    expect(
      FreelancerProfileInputSchema.safeParse({
        displayName: 'Alex Rivera',
        headline: 'Designer',
        industries: ['Hospitality & Food'],
        services: ['Design'],
        hourlyRate: 2,
      }).success,
    ).toBe(false);

    // Unknown industry rejected
    expect(
      FreelancerProfileInputSchema.safeParse({
        displayName: 'Alex Rivera',
        headline: 'Designer',
        industries: ['Space Travel'],
        services: ['Design'],
      }).success,
    ).toBe(false);
  });

  it('computes estimate ranges accurately and handles missing hours or rate honestly', () => {
    const missingHours = calcEstimateRange({
      confirmedCount: 0,
      pagesCount: 0,
      sectionsCount: 0,
      rateAmount: 60,
      currency: 'USD',
    });
    expect(missingHours.hasHours).toBe(false);
    expect(formatEstimateLine(missingHours)).toBe('Ask for a quote');

    const missingRate = calcEstimateRange({
      confirmedCount: 3,
      pagesCount: 2,
      sectionsCount: 4,
      rateAmount: null,
      currency: 'USD',
    });
    expect(missingRate.hasHours).toBe(true);
    expect(formatEstimateLine(missingRate)).toBe('Rate on request');

    const withBoth = calcEstimateRange({
      confirmedCount: 2,
      pagesCount: 2,
      sectionsCount: 4,
      rateAmount: 50,
      currency: 'EUR',
    });
    expect(withBoth.minMoney).toBe(withBoth.minHours * 50);
    expect(withBoth.maxMoney).toBe(withBoth.maxHours * 50);
    expect(formatEstimateLine(withBoth)).toContain('EUR');
  });

  it('never returns hidden profiles and returns public fields only', async () => {
    await upsertFreelancerProfile('user_hidden', {
      displayName: 'Hidden Dev',
      headline: 'Private',
      bio: '',
      industries: ['Tech & SaaS'],
      services: ['Frontend Build'],
      hourlyRate: 80,
      currency: 'USD',
      availability: 'available',
      showInDirectory: false,
      hoursPerPageOverride: null,
    });

    await upsertFreelancerProfile('user_visible', {
      displayName: 'Visible Dev',
      headline: 'Public builder',
      bio: 'Ready to help',
      industries: ['Tech & SaaS'],
      services: ['Frontend Build'],
      hourlyRate: 90,
      currency: 'USD',
      availability: 'available',
      showInDirectory: true,
      hoursPerPageOverride: null,
    });

    const list = await listPublicFreelancerProfiles();
    expect(list).toHaveLength(1);
    expect(list[0].userId).toBe('user_visible');
    expect('email' in list[0]).toBe(false);
    expect('passwordHash' in list[0]).toBe(false);
  });
});
