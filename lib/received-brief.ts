import type { BriefSnapshotState } from '@/lib/snapshots/schema';
import { parseBriefSnapshot } from '@/lib/share';
import { createBriefArchive } from '@/lib/brief-document';

// Convert the server-authorized immutable snapshot into the same validated
// archive format used by Word/JSON imports. Never silently discard scope data.
export function receivedBriefArchive(state: BriefSnapshotState) {
  const answers = state.answers ?? [];
  const parsed = parseBriefSnapshot({
    v: 4,
    projectType: state.projectType,
    text: state.text,
    answers: answers.filter(answer => answer.origin !== 'ai'),
    aiAnswers: answers.filter(answer => answer.origin === 'ai' && answer.status === 'confirmed' && answer.snapshot && answer.choice !== 'suggested'),
    briefEdits: state.editedBriefValues ?? {},
    changeRequests: state.changeRequests ?? [],
    decisionLog: state.decisionLog ?? [],
    ...(state.design ? { design: state.design } : {}),
  });
  return createBriefArchive(parsed);
}
