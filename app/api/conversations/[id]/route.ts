import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import {
  getConversationForParticipant,
  updateConversationAction,
} from '@/lib/chat/repo';
import { ConversationActionSchema } from '@/lib/chat/schema';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to view this conversation.');
  }
  const { id } = await context.params;
  const res = await getConversationForParticipant(id, user.id);
  if (!res.ok) {
    return authError(res.status, 'unauthorized', res.error);
  }
  return authJson({ ok: true, conversation: res.conversation });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to update this conversation.');
  }

  const parsedBody = await parseJsonBody(request, 8 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = ConversationActionSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Invalid conversation action.');
  }

  const { id } = await context.params;
  const res = await updateConversationAction(
    id,
    user.id,
    parsed.data.action,
    parsed.data.reason,
  );
  if (!res.ok) {
    return authError(res.status, 'invalid_input', res.error);
  }

  return authJson({ ok: true, conversation: res.conversation });
}
