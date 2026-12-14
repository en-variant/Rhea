import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as registerPost } from '@/app/api/auth/register/route';
import { POST as loginPost } from './route';
import { setAuthRepoForTests } from '@/lib/auth/repo';
import { MemoryAuthRepo } from '@/lib/auth/repo.memory';

const repo = new MemoryAuthRepo();

function makeRequest(url: string, body: unknown) {
  return new NextRequest(url, {
    method: 'POST',
    headers: {
      Origin: 'http://localhost:3000',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  repo.clear();
  setAuthRepoForTests(repo);
});

afterEach(() => {
  setAuthRepoForTests(null);
  vi.restoreAllMocks();
});

describe('POST /api/auth/login', () => {
  it('returns a readable service-unavailable response when the auth repository fails', async () => {
    vi.spyOn(repo, 'findUserByEmail').mockRejectedValue(
      new Error('database connection unavailable'),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        email: 'client@example.com',
        password: 'StrongPassword99!',
      }),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: 'service_unavailable',
      message: 'Sign-in is temporarily unavailable. Please try again shortly.',
    });
  });

  it('signs in a registered user without returning tokens or passwordHash', async () => {
    await registerPost(
      makeRequest('http://localhost:3000/api/auth/register', {
        name: 'Client User',
        email: 'client@example.com',
        password: 'StrongPassword99!',
        confirmPassword: 'StrongPassword99!',
        role: 'client',
        acceptedTerms: true,
      }),
    );

    const response = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        email: 'client@example.com',
        password: 'StrongPassword99!',
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.json();
    expect(body).toEqual({
      ok: true,
      user: {
        id: expect.any(String),
        email: 'client@example.com',
        name: 'Client User',
        role: 'client',
      },
    });
    expect(JSON.stringify(body)).not.toMatch(/passwordHash|refreshHash|token/i);
  });

  it('returns generic invalid_credentials for unknown email and wrong password', async () => {
    const unknown = await loginPost(
      makeRequest('http://localhost:3000/api/auth/login', {
        email: 'nobody@example.com',
        password: 'StrongPassword99!',
      }),
    );
    expect(unknown.status).toBe(401);
    expect(await unknown.json()).toEqual({
      ok: false,
      code: 'invalid_credentials',
      message: 'Incorrect email or password.',
    });
  });
});
