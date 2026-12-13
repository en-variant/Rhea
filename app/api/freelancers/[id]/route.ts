import type { NextRequest } from 'next/server';
import { authError, authJson } from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { getSessionFromRequest } from '@/lib/auth/session';
import { countCompletedProjects, publishedFreelancerProfile } from '@/lib/freelancer-profile';

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const viewer = await getSessionFromRequest(request);
  if (!viewer || viewer.guest) return authError(401, 'unauthorized', 'Sign in to view freelancer profiles.');
  const { id } = await context.params;
  if (!id || id.length > 100) return authError(404, 'invalid_input', 'Profile not found.');
  const repo = await getAuthRepo();
  if (!repo) return authError(503, 'disabled', 'Profiles are temporarily unavailable.');
  const user = await repo.findUserById(id);
  if (!user || !publishedFreelancerProfile(user)) return authError(404, 'invalid_input', 'Profile not found.');
  const profile = publishedFreelancerProfile(user, countCompletedProjects(await repo.listBriefsByUserId(id)));
  return authJson({ ok: true, profile });
}
