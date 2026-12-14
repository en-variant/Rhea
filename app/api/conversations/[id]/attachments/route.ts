import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { getAuthRepo } from '@/lib/auth/repo';
import { getConversationForParticipant, sendMessageInConversation } from '@/lib/chat/repo';
import { SendAttachmentSchema, buildProposalAttachment, MAX_ATTACHMENT_REQUEST_BYTES } from '@/lib/chat/attachments';
import { validateFileAttachment } from '@/lib/chat/file-attachment';
import { readImportedBrief } from '@/lib/freelancer';
import { getBriefSnapshotById } from '@/lib/snapshots/repo';
import { receivedBriefArchive } from '@/lib/received-brief';

export async function POST(request: NextRequest, { params }: {params:Promise<{id:string}>}) {
  const origin = validateOriginAndContentType(request);
  if (origin) return origin;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401,'unauthorized','Sign in to send attachments.');
  const {id} = await params;
  const found = await getConversationForParticipant(id,user.id);
  if (!found.ok) return authError(found.status,'unauthorized',found.error);
  const conv = found.conversation;
  if (conv.status !== 'accepted' || conv.blockedBy) return authError(403,'unauthorized','Attachments require an accepted, open conversation.');
  const body = await parseJsonBody(request, MAX_ATTACHMENT_REQUEST_BYTES);
  if (!body.ok) return body.response;
  const parsed = SendAttachmentSchema.safeParse(body.data);
  if (!parsed.success) return authError(400,'invalid_input','Invalid attachment or file too large (2 MB maximum).');
  const input = parsed.data;
  try {
    let attachment;
    if (input.kind === 'file') attachment = validateFileAttachment(input.name,input.base64);
    else {
      if (user.role !== 'freelancer' || conv.freelancerUserId !== user.id) return authError(403,'unauthorized','Only the assigned freelancer can send this proposal.');
      if (!conv.projectId || input.projectId !== conv.projectId) return authError(403,'unauthorized','Open the project linked to this conversation before sharing a proposal.');
      const repo = await getAuthRepo();
      if (!repo) return authError(503,'disabled','Accounts unavailable.');
      const stored = (await repo.listBriefsByUserId(user.id)).find(r=>r._id===input.projectId);
      const record = stored ? readImportedBrief({...stored,updatedAt:new Date(stored.updatedAt).toISOString()}) : null;
      const snapshot = await getBriefSnapshotById(conv.snapshotId,user.id);
      if (!record || !snapshot.ok || record.sourceSnapshotId !== conv.snapshotId || receivedBriefArchive(snapshot.snapshot.state).encoded !== record.encoded)
        return authError(403,'unauthorized','This project does not match the original client brief. Reopen the incoming request.');
      attachment = buildProposalAttachment(record,input.kind);
    }
    const sent = await sendMessageInConversation(id,user.id,attachment.meta.title,attachment);
    if (!sent.ok) return authError(sent.status,'invalid_input',sent.error);
    return authJson({ok:true,viewerId:user.id,message:{...sent.message,isMine:true}},{status:201});
  } catch (error) {
    return authError(400,'invalid_input',error instanceof Error ? error.message : 'Could not send attachment.');
  }
}
