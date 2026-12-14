import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { CreateScopeRequestSchema } from '@/lib/scope-guard';
import { createScopeChangeRequest, listScopeGuard } from '@/lib/scope-guard/repo';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view change requests.');
  const { id } = await context.params;
  const result = await listScopeGuard(id, user.id);
  if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : 'forbidden', result.error);
  return authJson({ ok: true, requests: result.requests, totals: result.totals });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const origin = validateOriginAndContentType(request);
  if (origin) return origin;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to create a change request.');
  const parsed = await parseJsonBody(request, 16 * 1024);
  if (!parsed.ok) return parsed.response;
  const input = CreateScopeRequestSchema.safeParse(parsed.data);
  if (!input.success) return authError(400, 'invalid_input', input.error.issues[0]?.message ?? 'Invalid change request.');
  const { id } = await context.params;
  const result = await createScopeChangeRequest(id, user.id, input.data);
  if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : result.status === 409 ? 'invalid_state' : 'invalid_input', result.error);
  return authJson({ ok: true, request: result.request }, { status: 201 });
}
