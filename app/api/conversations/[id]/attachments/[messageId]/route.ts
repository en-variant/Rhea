import type { NextRequest } from 'next/server';
import { authError, authJson } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { getMessageAttachment } from '@/lib/chat/repo';

export async function GET(request: NextRequest, { params }: {params:Promise<{id:string;messageId:string}>}) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401,'unauthorized','Sign in to view attachments.');
  const {id,messageId} = await params;
  const found = await getMessageAttachment(id,user.id,messageId);
  if (!found.ok) return authError(found.status,'unauthorized',found.error);
  if (found.data.kind === 'file') {
    return new Response(new Uint8Array(Buffer.from(found.data.base64,'base64')), {headers:{
      'Content-Type':'application/octet-stream', 'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(found.attachment.title).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)),
      'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff', 'Content-Security-Policy':"default-src 'none'; sandbox",
    }});
  }
  return authJson(found);
}
