import { describe, expect, it } from 'vitest';
import { recommendJobs } from './recommendations';
import type { FreelancerProfileRecord } from './schema';
import type { JobRecord } from '@/lib/marketplace/schema';

const profile: FreelancerProfileRecord = {
  displayName: 'Alex Designer',
  headline: 'Website designer',
  bio: 'I build thoughtful websites.',
  industries: ['Tech & SaaS'],
  services: ['Full Website', 'Design'],
  hourlyRate: 50,
  currency: 'USD',
  availability: 'available',
  showInDirectory: true,
  hoursPerPageOverride: null,
  location: 'Remote',
  languages: ['English'],
  portfolio: [],
  servicePrices: [],
  userId: 'freelancer-1',
  isDemo: false,
  updatedAt: '2025-01-01T00:00:00.000Z',
};

function job(id: string, title: string, projectType: string, updatedAt: string): JobRecord {
  return {
    id,
    clientUserId: `client-${id}`,
    snapshotId: `snapshot-${id}`,
    title,
    summary: 'A project brief with enough detail to describe its scope.',
    projectType,
    scope: 'Plan the project delivery and launch process.',
    timeline: '4 weeks',
    briefVersion: 1,
    status: 'open',
    createdAt: updatedAt,
    updatedAt,
  };
}

describe('recommendJobs', () => {
  it('ranks briefs matching the freelancer services and industries first', () => {
    const olderMatch = job('match-old', 'SaaS marketing website', 'Website design', '2025-01-01T00:00:00.000Z');
    const newerMismatch = job('mismatch-new', 'Restaurant booking site', 'Hospitality', '2025-02-01T00:00:00.000Z');
    const newerMatch = job('match-new', 'Tech startup website', 'Full Website', '2025-01-15T00:00:00.000Z');

    expect(recommendJobs([olderMatch, newerMismatch, newerMatch], profile).map(({ id }) => id))
      .toEqual(['match-new', 'match-old']);
  });

  it('respects the requested result limit', () => {
    expect(recommendJobs([
      job('one', 'Website', 'Web design', '2025-01-01T00:00:00.000Z'),
      job('two', 'Website', 'Web design', '2025-01-02T00:00:00.000Z'),
    ], profile, 1)).toHaveLength(1);
  });
});
