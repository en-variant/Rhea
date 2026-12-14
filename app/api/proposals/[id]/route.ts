import type { NextRequest } from 'next/server';
import { authError, authJson, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { withdrawProposal } from '@/lib/marketplace/repo';

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to manage proposals.');
  if (user.role !== 'freelancer') return authError(403, 'unauthorized', 'Only freelancers can withdraw proposals.');
  const { id } = await context.params;
  const proposal = await withdrawProposal(id, user.id);
  if (!proposal) return authError(409, 'invalid_input', 'Proposal cannot be withdrawn.');
  return authJson({ ok: true, proposal });
}
