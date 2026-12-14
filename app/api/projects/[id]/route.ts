import type { NextRequest } from 'next/server';
import { authError, authJson, parseJsonBody, validateOriginAndContentType } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { ProjectStatusPatchSchema } from '@/lib/marketplace/schema';
import { transitionProject } from '@/lib/marketplace/repo';

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to update projects.');
  const parsedBody = await parseJsonBody(request, 4096);
  if (!parsedBody.ok) return parsedBody.response;
  const parsed = ProjectStatusPatchSchema.safeParse(parsedBody.data);
  if (!parsed.success) return authError(400, 'invalid_input', 'Invalid project status update.');
  const { id } = await context.params;
  const result = await transitionProject(id, user.id, parsed.data.status, parsed.data.note);
  if (!result.ok) return authError(result.status, 'invalid_input', result.error);
  return authJson({ ok: true, project: result.project });
}
