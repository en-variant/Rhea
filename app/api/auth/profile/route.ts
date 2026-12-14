import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { ProfilePatchSchema } from '@/lib/auth/schemas';
import { getSessionFromRequest } from '@/lib/auth/session';
import { toPublicUser, type Currency } from '@/lib/auth/types';

export async function PATCH(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to update your profile.');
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

  const parsed = ProfilePatchSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid profile update.';
    return authError(400, 'invalid_input', firstIssue);
  }

  if (
    (parsed.data.freelancerProfile !== undefined || parsed.data.hourlyRate !== undefined)
    && user.role !== 'freelancer'
  ) {
    return authError(403, 'unauthorized', 'Only freelancer accounts can update freelancer pricing.');
  }
  const updated = await repo.updateUserProfile(user.id, {
    freelancerProfile: parsed.data.freelancerProfile,
    name: parsed.data.name,
    business: parsed.data.business,
    focus: parsed.data.focus,
    hourlyRate:
      parsed.data.hourlyRate === null
        ? null
        : parsed.data.hourlyRate
          ? {
              amount: parsed.data.hourlyRate.amount,
              currency: parsed.data.hourlyRate.currency as Currency,
            }
          : undefined,
  });

  if (!updated) {
    return authError(401, 'unauthorized', 'Account not found.');
  }

  return authJson({ ok: true, user: toPublicUser(updated) });
}
