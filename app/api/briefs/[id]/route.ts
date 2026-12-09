import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { getSessionFromRequest } from '@/lib/auth/session';

export const runtime = 'nodejs';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to delete briefs.');
  }

  const repo = await getAuthRepo();
  if (!repo) {
    return authError(
      503,
      'disabled',
      'Accounts are unavailable right now. You can continue as a guest.',
    );
  }

  const { id } = await context.params;
  if (!id || id.length > 100) {
    return authError(400, 'invalid_input', 'Invalid brief ID.');
  }

  const deleted = await repo.deleteBrief(user.id, id);
  if (!deleted) {
    return authError(404, 'invalid_input', 'Brief not found.');
  }

  return authJson({ ok: true });
}
