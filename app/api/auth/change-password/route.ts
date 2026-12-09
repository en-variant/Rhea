import type { NextRequest } from 'next/server';
import { getRefreshCookieName } from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import {
  hashPassword,
  validatePasswordPolicy,
  verifyPassword,
} from '@/lib/auth/password';
import { getAuthRepo } from '@/lib/auth/repo';
import { ChangePasswordSchema } from '@/lib/auth/schemas';
import { getSessionFromRequest } from '@/lib/auth/session';
import { hashRefreshToken } from '@/lib/auth/tokens';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to change your password.');
  }

  const repo = await getAuthRepo();
  if (!repo) {
    return authError(
      503,
      'disabled',
      'Accounts are unavailable right now. You can continue as a guest.',
    );
  }

  const parsedBody = await parseJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = ChangePasswordSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid password input.';
    return authError(400, 'invalid_input', firstIssue);
  }

  const dbUser = await repo.findUserById(user.id);
  if (!dbUser) {
    return authError(401, 'unauthorized', 'Account not found.');
  }

  const currentValid = await verifyPassword(
    parsed.data.currentPassword,
    dbUser.passwordHash,
  );
  if (!currentValid) {
    return authError(401, 'invalid_credentials', 'Current password is incorrect.');
  }

  const policy = validatePasswordPolicy(parsed.data.newPassword, dbUser.email);
  if (!policy.valid) {
    return authError(400, 'invalid_input', policy.reason ?? 'Password does not meet requirements.');
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  await repo.updateUserPassword(dbUser._id, nextHash);

  const refreshToken = request.cookies.get(getRefreshCookieName())?.value;
  let currentSessionId: string | undefined;
  if (refreshToken) {
    const currentSession = await repo.findSessionByRefreshHash(
      hashRefreshToken(refreshToken),
    );
    if (currentSession && currentSession.userId === dbUser._id) {
      currentSessionId = currentSession._id;
    }
  }

  await repo.deleteSessionsByUserId(dbUser._id, currentSessionId);

  return authJson({ ok: true });
}
