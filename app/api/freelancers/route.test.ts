import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';
import { _resetFreelancersMemoryForTest } from '@/lib/freelancers/repo';

describe('GET /api/freelancers', () => {
  const originalMongoUri = process.env.MONGODB_URI;

  beforeEach(() => {
    delete process.env.MONGODB_URI;
    vi.stubEnv('NODE_ENV', 'development');
    _resetFreelancersMemoryForTest();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    if (originalMongoUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = originalMongoUri;
    _resetFreelancersMemoryForTest();
  });

  it('shows clearly labeled sample profiles in local development when the directory is empty', async () => {
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.profiles).toHaveLength(8);
    expect(data.profiles.every((profile: { isDemo: boolean }) => profile.isDemo)).toBe(true);
    expect(data.profiles.map((profile: { displayName: string }) => profile.displayName)).toContain(
      'Demo freelancer A',
    );
  });

  it('does not seed sample profiles in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.profiles).toEqual([]);
  });
});
