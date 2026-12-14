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
  listMessagesForParticipant,
  scheduleAutomatedDemoReply,
  sendMessageInConversation,
} from '@/lib/chat/repo';
import { SendMessageSchema } from '@/lib/chat/schema';
import { messageIsMine, resolveMessageSenderId } from '@/lib/chat/identity';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to read messages.');
  }
  const { id } = await context.params;
  const afterId = request.nextUrl.searchParams.get('afterId');
  const res = await listMessagesForParticipant(id, user.id, afterId);
  if (!res.ok) {
    return authError(res.status, 'unauthorized', res.error);
  }
  const messages = res.messages.map((message) => {
    const senderUserId = resolveMessageSenderId(message, res.conversation);
    const isMine = messageIsMine(message, res.conversation, user.id);
    return {
      ...message,
      ...(senderUserId ? { senderUserId } : {}),
      ...(isMine !== null ? { isMine } : {}),
    };
  });
  return authJson({
    ok: true,
    conversation: res.conversation,
    viewerId: user.id,
    messages,
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to send messages.');
  }

  const parsedBody = await parseJsonBody(request, 8 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = SendMessageSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Message must be 1 to 2000 characters.');
  }

  const { id } = await context.params;
  const sent = await sendMessageInConversation(id, user.id, parsed.data.body);
  if (!sent.ok) {
    if (sent.status === 429 && sent.retryAfterSeconds) {
      return authJson(
        { ok: false, error: sent.error, retryAfterSeconds: sent.retryAfterSeconds },
        {
          status: 429,
          headers: { 'Retry-After': String(sent.retryAfterSeconds) },
        },
      );
    }
    return authError(sent.status, 'invalid_input', sent.error);
  }

  const convRes = await getConversationForParticipant(id, user.id);
  if (convRes.ok && convRes.conversation.isDemo && convRes.conversation.clientUserId === user.id) {
    await scheduleAutomatedDemoReply({
      conversationId: id,
      senderUserId: convRes.conversation.freelancerUserId,
      body: 'Thanks for the update! I have noted that in your demo thread.',
      delayMs: 1200,
    });
  }

  return authJson({ ok: true, viewerId: user.id, message: { ...sent.message, isMine: true } }, { status: 201 });
}
