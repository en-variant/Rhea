import { describe, expect, it } from 'vitest';
import { POST } from './route';

function loginRequest(payload: Record<string, string>) {
  return new Request('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

describe('POST /api/auth/login', () => {
  it('creates a client session', async () => {
    const response = await POST(
      loginRequest({
        email: 'client@example.com',
        password: 'secure-password',
        name: 'Client User',
        role: 'client',
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.user.role).toBe('client');
    expect(body.user.name).toBe('Client User');
    expect(response.headers.get('set-cookie')).toContain('rhea_session=');
  });

  it('defaults unspecified roles to client', async () => {
    const response = await POST(
      loginRequest({
        email: 'person@example.com',
        password: 'secure-password',
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.user.role).toBe('client');
  });

  it('rejects freelancer sign-in or registration without creating a session', async () => {
    const response = await POST(
      loginRequest({
        email: 'freelancer@example.com',
        password: 'secure-password',
        name: 'Freelancer',
        role: 'freelancer',
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toContain('Landing Soon');
    expect(response.headers.get('set-cookie')).toBeNull();
  });
});
