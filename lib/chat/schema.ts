import { z } from 'zod';
import type { AttachmentMeta, AttachmentData } from './attachments';

export const CONVERSATION_STATUSES = [
  'requested',
  'accepted',
  'declined',
  'closed',
  'withdrawn',
] as const;

export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];

export const MESSAGE_KINDS = ['text', 'system', 'brief', 'proposal', 'attachment', 'change_request'] as const;
export type MessageKind = (typeof MESSAGE_KINDS)[number];

export const DECLINE_REASONS = [
  'Outside my availability',
  'Not my specialty',
  'Budget or scope mismatch',
] as const;

export const CreateConversationSchema = z
  .object({
    freelancerUserId: z.string().trim().min(1).max(80),
    snapshotId: z.string().trim().min(1).max(80),
    note: z.string().trim().max(1000).default(''),
    consentConfirmed: z.literal(true),
  })
  .strict();

export const SendMessageSchema = z
  .object({
    body: z.string().trim().min(1).max(2000),
  })
  .strict();

export const ConversationActionSchema = z
  .object({
    action: z.enum([
      'accept',
      'decline',
      'withdraw',
      'block',
      'report',
      'hide',
      'close',
    ]),
    reason: z.string().trim().max(200).optional(),
  })
  .strict();

export interface ConversationRecord {
  id: string;
  clientUserId: string;
  clientName: string;
  freelancerUserId: string;
  freelancerName: string;
  senderId?: string;
  recipientId?: string;
  projectId?: string;
  viewerCanAccept?: boolean;
  viewerCanDecline?: boolean;
  viewerCanWithdraw?: boolean;
  snapshotId: string;
  status: ConversationStatus;
  declineReason?: string;
  clientUnread: number;
  freelancerUnread: number;
  blockedBy?: string | null;
  hiddenFor: string[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  senderUserId?: string;
  isMine?: boolean;
  requestId?: string;
  projectId?: string;
  snapshotId?: string;
  clientMessageId?: string;
  revision?: number;
  kind: MessageKind;
  body: string;
  label?: string;
  attachment?: AttachmentMeta;
  attachmentData?: AttachmentData;
  sequence?: number;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  conversationId: string;
  reporterUserId: string;
  reason: string;
  createdAt: string;
}
