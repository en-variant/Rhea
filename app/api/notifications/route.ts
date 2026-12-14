import type { NextRequest } from 'next/server';
import { authError, authJson, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { listNotifications, markNotificationsRead } from '@/lib/marketplace/repo';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view notifications.');
  return authJson({ ok: true, notifications: await listNotifications(user.id) });
}

export async function PATCH(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to update notifications.');
  await markNotificationsRead(user.id);
  return authJson({ ok: true });
}
