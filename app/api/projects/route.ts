import type { NextRequest } from 'next/server';
import { authError, authJson } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { listProjectsForUser } from '@/lib/marketplace/repo';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view projects.');
  return authJson({ ok: true, projects: await listProjectsForUser(user.id) });
}
