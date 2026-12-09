import type { NextRequest } from 'next/server';
import { clearAuthCookies } from '@/lib/auth/cookies';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { verifyPassword } from '@/lib/auth/password';
import { getAuthRepo } from '@/lib/auth/repo';
import { DeleteAccountSchema } from '@/lib/auth/schemas';
import { getSessionFromRequest } from '@/lib/auth/session';

export const runtime = 'nodejs';

export async function DELETE(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to delete it.');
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

  const parsed = DeleteAccountSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Password is required to delete your account.');
  }

  const dbUser = await repo.findUserById(user.id);
  if (!dbUser) {
    return authError(401, 'unauthorized', 'Account not found.');
  }

  const valid = await verifyPassword(parsed.data.password, dbUser.passwordHash);
  if (!valid) {
    return authError(401, 'invalid_credentials', 'Password is incorrect.');
  }

  await repo.deleteUserCascade(dbUser._id);

  const response = authJson({ ok: true });
  clearAuthCookies(response);
  return response;
}
