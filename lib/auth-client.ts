import type { AuthUser, UserRole } from '@/lib/auth';

export interface LoginCredentials {
  email: string;
  password: string;
  name?: string;
  role?: UserRole;
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.email === 'string' &&
    typeof candidate.name === 'string' &&
    (candidate.role === 'client' || candidate.role === 'freelancer')
  );
}

export async function loginWithCredentials(
  credentials: LoginCredentials,
): Promise<AuthUser> {
  let response: Response;
  try {
    response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
  } catch {
    throw new Error('Could not complete sign in. Please try again.');
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The sign-in response could not be read. Please try again.');
  }

  const data =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : {};
  if (!response.ok || !isAuthUser(data.user)) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'Unable to process login request.',
    );
  }

  return data.user;
}
