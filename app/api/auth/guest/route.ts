import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { setAuthCookies } from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { GuestSchema } from '@/lib/auth/schemas';
import { signAccessToken } from '@/lib/auth/tokens';
import type { AuthUser } from '@/lib/auth/types';

export const runtime = 'nodejs';

const GUEST_TTL_SECONDS = 2 * 60 * 60; // 2 hours

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = GuestSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Choose a valid role to continue as a guest.');
  }

  const role = parsed.data.role;
  const guestId = `guest:${randomUUID()}`;
  const accessToken = await signAccessToken(
    { sub: guestId, role, guest: true },
    { ttlSeconds: GUEST_TTL_SECONDS },
  );

  const guestUser: AuthUser = {
    id: guestId,
    email: 'guest@rhea.local',
    name: role === 'freelancer' ? 'Guest (Freelancer)' : 'Guest (Client)',
    role,
    guest: true,
  };

  const response = authJson({ ok: true, user: guestUser });
  setAuthCookies(response, {
    accessToken,
    accessMaxAgeSeconds: GUEST_TTL_SECONDS,
  });
  return response;
}
