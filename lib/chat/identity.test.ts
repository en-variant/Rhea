import { ObjectId } from 'mongodb';
import { describe, expect, it } from 'vitest';
import { messageIsMine, normalizeIdentityId, sameIdentityId } from './identity';
import type { ConversationRecord, MessageRecord } from './schema';

const conversation = {
  clientUserId: 'client-123',
  freelancerUserId: 'freelancer-456',
  clientName: 'Alex Lee',
  freelancerName: 'Alex Lee',
} as ConversationRecord;

describe('chat participant identity', () => {
  it('normalizes Mongo ObjectIds and string ids to the same identity', () => {
    const id = '64b64c7b9f1e2d3a4b5c6d7e';
    expect(normalizeIdentityId(new ObjectId(id))).toBe(id);
    expect(sameIdentityId(new ObjectId(id), id)).toBe(true);
  });

  it('distinguishes participants with identical display names', () => {
    const message = {
      senderUserId: conversation.clientUserId,
      kind: 'text',
    } as MessageRecord;

    expect(conversation.clientName).toBe(conversation.freelancerName);
    expect(messageIsMine(message, conversation, conversation.clientUserId)).toBe(true);
    expect(messageIsMine(message, conversation, conversation.freelancerUserId)).toBe(false);
  });

  it('uses only unambiguous conversation context for legacy message ownership', () => {
    expect(messageIsMine({ kind: 'brief' }, conversation, conversation.clientUserId)).toBe(true);
    expect(messageIsMine({ kind: 'proposal' }, conversation, conversation.freelancerUserId)).toBe(true);
    expect(messageIsMine({ kind: 'text' }, conversation, conversation.freelancerUserId)).toBeNull();
    expect(messageIsMine({ kind: 'system' }, conversation, conversation.freelancerUserId)).toBeNull();
  });
});
