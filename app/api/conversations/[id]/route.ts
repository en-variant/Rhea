import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import {
  conversationForViewer,
  getConversationForParticipant,
  updateConversationAction,
} from '@/lib/chat/repo';
import { ConversationActionSchema } from '@/lib/chat/schema';
import { ensureAcceptedProject } from '@/lib/chat/acceptance';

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
  if (
    res.conversation.status === 'accepted' &&
    res.conversation.freelancerUserId === user.id &&
    !res.conversation.projectId
  ) {
    const ensured = await ensureAcceptedProject(id, user.id);
    if (!ensured.ok) {
      const code = ensured.status === 403
        ? 'forbidden'
        : ensured.status === 404
          ? 'not_found'
          : ensured.status === 409
            ? 'invalid_state'
            : 'disabled';
      return authError(ensured.status, code, ensured.error);
    }
    return authJson({
      ok: true,
      viewerId: user.id,
      conversation: conversationForViewer(ensured.conversation, user.id),
    });
  }
  return authJson({
    ok: true,
    viewerId: user.id,
    conversation: conversationForViewer(res.conversation, user.id),
  });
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
    const code = res.status === 403
      ? 'forbidden'
      : res.status === 404
        ? 'not_found'
        : res.status === 409
          ? 'invalid_state'
          : 'invalid_input';
    return authError(res.status, code, res.error);
  }

  if (parsed.data.action === 'accept') {
    const ensured = await ensureAcceptedProject(id, user.id);
    if (!ensured.ok) {
      const code = ensured.status === 403
        ? 'forbidden'
        : ensured.status === 404
          ? 'not_found'
          : ensured.status === 409
            ? 'invalid_state'
            : 'disabled';
      return authError(ensured.status, code, ensured.error);
    }
    return authJson({
      ok: true,
      viewerId: user.id,
      projectId: ensured.projectId,
      conversation: conversationForViewer(ensured.conversation, user.id),
    });
  }

  return authJson({
    ok: true,
    viewerId: user.id,
    conversation: conversationForViewer(res.conversation, user.id),
  });
}
