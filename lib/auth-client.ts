import type { AuthUser, FocusArea, HourlyRate, UserRole } from '@/lib/auth';

export interface LoginCredentials {
  email: string;
  password: string;
  remember?: boolean;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
  business?: string;
  focus?: FocusArea;
  hourlyRate?: HourlyRate;
  acceptedTerms: true;
}

export class AuthClientError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = 'AuthClientError';
    this.code = code;
  }
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.email === 'string' &&
    typeof candidate.name === 'string' &&
    (candidate.role === 'client' || candidate.role === 'freelancer')
  );
}

async function postAuthEndpoint(
  url: string,
  body: unknown,
  fallbackError: string,
): Promise<AuthUser> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthClientError(fallbackError);
  }

  let payload: unknown = null;
  let unreadableResponse = false;
  try {
    const text = await response.text();
    if (text.trim()) payload = JSON.parse(text) as unknown;
    else unreadableResponse = true;
  } catch {
    unreadableResponse = true;
  }

  const data =
    payload && typeof payload === 'object'
      ? (payload as Record<string, unknown>)
      : {};
  if (!response.ok || !isAuthUser(data.user)) {
    const message =
      typeof data.message === 'string'
        ? data.message
        : typeof data.error === 'string'
          ? data.error
          : unreadableResponse
            ? `The sign-in service returned an unreadable response (HTTP ${response.status}). Please try again.`
            : fallbackError;
    const code = typeof data.code === 'string' ? data.code : undefined;
    throw new AuthClientError(message, code);
  }

  return data.user;
}

export async function loginWithCredentials(
  credentials: LoginCredentials,
): Promise<AuthUser> {
  return postAuthEndpoint(
    '/api/auth/login',
    credentials,
    'Could not complete sign in. Please try again.',
  );
}

export async function registerAccount(
  credentials: RegisterCredentials,
): Promise<AuthUser> {
  return postAuthEndpoint(
    '/api/auth/register',
    credentials,
    'Could not create your account. Please try again.',
  );
}

export async function continueAsGuest(role: UserRole = 'client'): Promise<AuthUser> {
  return postAuthEndpoint(
    '/api/auth/guest',
    { role },
    'Could not start guest mode. Please try again.',
  );
}
