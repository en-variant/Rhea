import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import {
  createConversationRequest,
  conversationForViewer,
  getLatestMessagePreviews,
  listConversationsForUser,
  scheduleAutomatedDemoReply,
} from '@/lib/chat/repo';
import { CreateConversationSchema } from '@/lib/chat/schema';
import { listPublicFreelancerProfiles } from '@/lib/freelancers/repo';
import {
  getBriefSnapshotById,
  getSnapshotTitlesForConversations,
} from '@/lib/snapshots/repo';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to view your inbox.');
  }
  const { conversations, unreadTotal } = await listConversationsForUser(user.id);
  const [lastMessages, projectTitles] = await Promise.all([
    getLatestMessagePreviews(conversations),
    getSnapshotTitlesForConversations(conversations, user.id),
  ]);
  return authJson({
    ok: true,
    viewerId: user.id,
    conversations: conversations.map((conversation) => ({
      ...conversation,
      projectTitle: projectTitles[conversation.snapshotId] ?? 'Project brief',
      lastMessage: lastMessages[conversation.id] ?? null,
    })),
    unreadTotal,
  });
}

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(
      401,
      'unauthorized',
      'Sign in to send your brief to a freelancer.',
    );
  }

  if (user.role !== 'client') return authError(403, 'unauthorized', 'Only a client account can send a brief.');

  const parsedBody = await parseJsonBody(request, 16 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = CreateConversationSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Please check your request details.');
  }

  const snapRes = await getBriefSnapshotById(parsed.data.snapshotId, user.id);
  if (!snapRes.ok) {
    return authError(snapRes.status, 'invalid_input', snapRes.error);
  }

  if (snapRes.snapshot.ownerUserId !== user.id) return authError(403, 'unauthorized', 'You can only send your own brief.');

  // Use the same public directory projection that the client selected from.
  // It includes both current and published legacy profiles, not hidden ones.
  const freelancer = (await listPublicFreelancerProfiles()).find(
    profile => profile.userId === parsed.data.freelancerUserId,
  );
  if (!freelancer) {
    return authError(404, 'invalid_input', 'Freelancer not found.');
  }

  const created = await createConversationRequest({
    clientUserId: user.id,
    clientName: user.name || 'Client',
    freelancerUserId: freelancer.userId,
    freelancerName: freelancer.displayName,
    snapshotId: parsed.data.snapshotId,
    note: parsed.data.note,
    isDemo: freelancer.isDemo,
  });

  if (!created.ok) {
    return authError(created.status, 'invalid_input', created.error);
  }

  if (freelancer.isDemo) {
    const openTopics = snapRes.snapshot.state.analysisItems
      .filter((i) => i.label === 'unclear' || i.label === 'missing')
      .slice(0, 3)
      .map((i) => i.topicId);
    const greeting =
      openTopics.length > 0
        ? `Thanks for sharing your brief! Before we start, could you clarify: ${openTopics.join(', ')}?`
        : 'Thanks for sharing your brief! Everything looks clear to review.';
    await scheduleAutomatedDemoReply({
      conversationId: created.conversation.id,
      senderUserId: freelancer.userId,
      body: greeting,
      delayMs: 1200,
    });
  }

  return authJson({
    ok: true,
    viewerId: user.id,
    conversation: conversationForViewer(created.conversation, user.id),
  }, { status: 201 });
}
