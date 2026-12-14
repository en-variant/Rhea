import type { ConversationRecord } from '@/lib/chat/schema';
import type { ProjectRecord } from './schema';

export function getAcceptedConversationsWithoutProjects(
  projects: ProjectRecord[],
  conversations: ConversationRecord[],
): ConversationRecord[] {
  return conversations.filter(
    (conversation) =>
      conversation.status === 'accepted' &&
      !projects.some(
        (project) =>
          project.snapshotId === conversation.snapshotId &&
          project.clientUserId === conversation.clientUserId &&
          project.freelancerUserId === conversation.freelancerUserId,
      ),
  );
}
