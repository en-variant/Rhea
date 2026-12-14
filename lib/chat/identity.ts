import type { ConversationRecord, MessageRecord } from './schema';

export function normalizeIdentityId(value: unknown): string | null {
  if (typeof value === 'string') {
    const id = value.trim();
    if (!id) return null;
    return /^[\da-f]{24}$/i.test(id) ? id.toLowerCase() : id;
  }

  if (value && typeof value === 'object' && 'toHexString' in value) {
    const toHexString = value.toHexString;
    if (typeof toHexString === 'function') {
      const id = toHexString.call(value);
      return typeof id === 'string' && /^[\da-f]{24}$/i.test(id)
        ? id.toLowerCase()
        : null;
    }
  }

  return null;
}

export function sameIdentityId(left: unknown, right: unknown): boolean {
  const leftId = normalizeIdentityId(left);
  const rightId = normalizeIdentityId(right);
  return leftId !== null && rightId !== null && leftId === rightId;
}

export function resolveMessageSenderId(
  message: Pick<MessageRecord, 'senderUserId' | 'kind' | 'label'>,
  conversation: Pick<ConversationRecord, 'clientUserId' | 'freelancerUserId'>,
): string | null {
  const senderId = normalizeIdentityId(message.senderUserId);
  if (senderId) return senderId;

  // Legacy brief and proposal records encode which participant created them.
  // Other legacy messages have no trustworthy ownership signal and stay neutral.
  if (message.kind === 'brief' || message.label === 'Project brief') {
    return normalizeIdentityId(conversation.clientUserId);
  }
  if (message.kind === 'proposal' || message.label === 'Automated demo reply') {
    return normalizeIdentityId(conversation.freelancerUserId);
  }
  return null;
}

export function messageIsMine(
  message: Pick<MessageRecord, 'senderUserId' | 'kind' | 'label'>,
  conversation: Pick<ConversationRecord, 'clientUserId' | 'freelancerUserId'>,
  viewerId: unknown,
): boolean | null {
  if (message.kind === 'system') return null;
  const senderId = resolveMessageSenderId(message, conversation);
  return senderId ? sameIdentityId(viewerId, senderId) : null;
}
