import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import {
  ApproveScopeSchema,
  DeclineScopeSchema,
  EditScopeRequestSchema,
  PriceScopeRequestSchema,
} from '@/lib/scope-guard';
import {
  approveScopeChangeRequest,
  declineScopeChangeRequest,
  editScopeChangeRequest,
  priceScopeChangeRequest,
} from '@/lib/scope-guard/repo';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; requestId: string }> },
) {
  const origin = validateOriginAndContentType(request);
  if (origin) return origin;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to update a change request.');
  const parsed = await parseJsonBody(request, 16 * 1024);
  if (!parsed.ok) return parsed.response;
  if (typeof parsed.data !== 'object' || parsed.data === null || !('action' in parsed.data)) {
    return authError(400, 'invalid_input', 'Action is required.');
  }
  const body = parsed.data as Record<string, unknown>;
  const action = body.action;
  const { id, requestId } = await context.params;

  if (action === 'price') {
    const input = PriceScopeRequestSchema.safeParse({
      extraHours: body.extraHours,
      extraCost: body.extraCost,
      currency: body.currency,
    });
    if (!input.success) return authError(400, 'invalid_input', input.error.issues[0]?.message ?? 'Invalid effort or price.');
    const result = await priceScopeChangeRequest(id, requestId, user.id, input.data);
    if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : result.status === 403 ? 'forbidden' : result.status === 409 ? 'invalid_state' : 'invalid_input', result.error);
    return authJson({ ok: true, request: result.request });
  }
  if (action === 'edit') {
    const input = EditScopeRequestSchema.safeParse({
      version: body.version,
      ...(typeof body.title === 'string' ? { title: body.title } : {}),
      ...(typeof body.description === 'string' ? { description: body.description } : {}),
      ...(typeof body.type === 'string' ? { type: body.type } : {}),
      ...(typeof body.affectedTopic === 'string' ? { affectedTopic: body.affectedTopic } : {}),
      ...(typeof body.affectedTopicLabel === 'string' ? { affectedTopicLabel: body.affectedTopicLabel } : {}),
      ...(typeof body.extraHours === 'object' && body.extraHours !== null ? { extraHours: body.extraHours } : {}),
      ...(typeof body.extraCost === 'object' && body.extraCost !== null ? { extraCost: body.extraCost } : {}),
      ...(typeof body.currency === 'string' ? { currency: body.currency } : {}),
    });
    if (!input.success) return authError(400, 'invalid_input', input.error.issues[0]?.message ?? 'Invalid edit.');
    const result = await editScopeChangeRequest(id, requestId, user.id, input.data);
    if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : result.status === 409 ? 'invalid_state' : 'invalid_input', result.error);
    return authJson({ ok: true, request: result.request });
  }
  if (action === 'approve') {
    const input = ApproveScopeSchema.safeParse({
      typedName: body.typedName,
      version: body.version,
    });
    if (!input.success) return authError(400, 'invalid_input', input.error.issues[0]?.message ?? 'Typed full name and version are required.');
    const result = await approveScopeChangeRequest(id, requestId, user.id, input.data);
    if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : result.status === 400 ? 'invalid_input' : 'invalid_state', result.error);
    return authJson({ ok: true, request: result.request });
  }
  if (action === 'decline') {
    const input = DeclineScopeSchema.safeParse({
      ...(typeof body.reason === 'string' ? { reason: body.reason } : {}),
    });
    if (!input.success) return authError(400, 'invalid_input', input.error.issues[0]?.message ?? 'Invalid decline.');
    const result = await declineScopeChangeRequest(id, requestId, user.id, input.data.reason);
    if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : 'invalid_state', result.error);
    return authJson({ ok: true, request: result.request });
  }
  return authError(400, 'invalid_input', 'Unknown change-request action.');
}
