import { describe, expect, it } from 'vitest';
import { createSessionToken, deriveDisplayName, verifySessionToken } from '@/lib/auth';

describe('Rhea Session Auth', () => {
  it('signs and verifies a valid session token', () => {
    const token = createSessionToken(
      { email: 'chandan@rhea.app', name: 'Chandan', role: 'freelancer' },
      1_700_000_000
    );
    const verified = verifySessionToken(token, 1_700_000_100);
    expect(verified).toEqual({
      email: 'chandan@rhea.app',
      name: 'Chandan',
      role: 'freelancer',
    });
  });

  it('rejects tampered or expired session tokens', () => {
    const token = createSessionToken(
      { email: 'client@rhea.app', name: 'Client', role: 'client' },
      1_700_000_000
    );
    expect(verifySessionToken(`${token}tamper`, 1_700_000_100)).toBeNull();
    expect(verifySessionToken(token, 1_800_000_000)).toBeNull();
    expect(verifySessionToken(undefined)).toBeNull();
  });

  it('derives readable names from email addresses when name is omitted', () => {
    expect(deriveDisplayName('raziq.gs@example.com')).toBe('Raziq Gs');
    expect(deriveDisplayName('vishal@example.com', 'Vishal Gowda')).toBe('Vishal Gowda');
  });
});
