import type { NextRequest } from 'next/server';
import { authError, authJson } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { listOpenJobs } from '@/lib/marketplace/repo';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view your jobs.');
  if (user.role !== 'client') return authError(403, 'unauthorized', 'Only clients can view this list.');
  const jobs = (await listOpenJobs()).filter((job) => job.clientUserId === user.id);
  return authJson({ ok: true, jobs });
}
