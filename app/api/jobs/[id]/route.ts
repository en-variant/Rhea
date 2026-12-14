import type { NextRequest } from 'next/server';
import { authError, authJson, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { cancelJob, getJob } from '@/lib/marketplace/repo';

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to view jobs.');
  const { id } = await context.params;
  const job = await getJob(id);
  if (!job) return authError(404, 'invalid_input', 'Job not found.');
  const isOwner = job.clientUserId === user.id;
  if (!isOwner && (user.role !== 'freelancer' || job.status !== 'open')) {
    return authError(403, 'unauthorized', 'You cannot view this job.');
  }
  return authJson({ ok: true, job });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to manage jobs.');
  if (user.role !== 'client') return authError(403, 'unauthorized', 'Only clients can withdraw jobs.');
  const { id } = await context.params;
  const job = await cancelJob(id, user.id);
  if (!job) return authError(403, 'unauthorized', 'Job not found or not owned by this account.');
  return authJson({ ok: true, job });
}
