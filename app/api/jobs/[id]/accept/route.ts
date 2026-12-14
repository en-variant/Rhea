import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { acceptProposal } from '@/lib/marketplace/repo';

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to accept proposals.');
  if (user.role !== 'client') return authError(403, 'unauthorized', 'Only clients can accept proposals.');
  const parsed = await parseJsonBody(request, 4096);
  if (!parsed.ok) return parsed.response;
  const data = parsed.data as { proposalId?: unknown };
  if (typeof data.proposalId !== 'string') return authError(400, 'invalid_input', 'Proposal ID is required.');
  const { id } = await context.params;
  const result = await acceptProposal(id, data.proposalId, user.id);
  if (!result.ok) return authError(result.status, 'invalid_input', result.error);
  return authJson({ ok: true, project: result.project });
}
