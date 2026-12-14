import { getAuthRepo } from '@/lib/auth/repo';
import { readImportedBrief } from '@/lib/freelancer';
import { receivedBriefArchive } from '@/lib/received-brief';
import { ensureDirectBriefProject } from '@/lib/marketplace/repo';
import {
  assignConversationProjectId,
  createAcceptanceSystemEvent,
  getConversationForParticipant,
} from './repo';
import { getBriefSnapshotById } from '@/lib/snapshots/repo';

export async function ensureAcceptedProject(
  conversationId: string,
  freelancerUserId: string,
): Promise<
  | { ok: true; projectId: string; conversation: import('./schema').ConversationRecord }
  | { ok: false; status: number; error: string }
> {
  const found = await getConversationForParticipant(conversationId, freelancerUserId);
  if (!found.ok) return found;
  const conversation = found.conversation;
  if (conversation.status !== 'accepted') {
    return { ok: false, status: 409, error: 'Accept the request before opening its project.' };
  }
  if (conversation.freelancerUserId !== freelancerUserId) {
    return { ok: false, status: 403, error: 'Only the assigned freelancer can open this project.' };
  }

  const snapshotResult = await getBriefSnapshotById(conversation.snapshotId, freelancerUserId);
  if (
    !snapshotResult.ok ||
    snapshotResult.snapshot.ownerUserId !== conversation.clientUserId
  ) {
    return { ok: false, status: 404, error: 'The original brief snapshot is unavailable.' };
  }
  const repo = await getAuthRepo();
  if (!repo) return { ok: false, status: 503, error: 'Freelancer projects are unavailable right now.' };

  const project = await ensureDirectBriefProject({
    conversationId: conversation.id,
    snapshotId: conversation.snapshotId,
    clientUserId: conversation.clientUserId,
    freelancerUserId,
  });
  const projectId = project.id;
  const archive = receivedBriefArchive(snapshotResult.snapshot.state);
  const record = await repo.createBriefIfMissing({
    _id: projectId,
    userId: freelancerUserId,
    title: snapshotResult.snapshot.title,
    state: {
      kind: 'freelancer-import-v1',
      encoded: archive.encoded,
      sourceSnapshotId: snapshotResult.snapshot.id,
      sourceSnapshotHash: snapshotResult.snapshot.hash,
      sourceSnapshotState: snapshotResult.snapshot.state,
      sourceConversationId: conversation.id,
      requestId: conversation.id,
      status: 'reviewing',
    },
  });
  const imported = readImportedBrief({
    ...record,
    updatedAt: record.updatedAt.toISOString(),
  });
  if (
    !imported ||
    imported.sourceSnapshotId !== conversation.snapshotId ||
    imported.sourceConversationId !== conversation.id ||
    imported.sourceSnapshotHash !== snapshotResult.snapshot.hash
  ) {
    return { ok: false, status: 409, error: 'The existing project does not match this request.' };
  }

  const linked = await assignConversationProjectId(
    conversation.id,
    freelancerUserId,
    projectId,
  );
  if (!linked.ok) return linked;
  const event = await createAcceptanceSystemEvent(
    conversation.id,
    freelancerUserId,
    projectId,
  );
  if (!event.ok) return event;
  return { ok: true, projectId, conversation: linked.conversation };
}
