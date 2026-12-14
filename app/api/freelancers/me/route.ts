import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import {
  getMyFreelancerProfile,
  upsertFreelancerProfile,
} from '@/lib/freelancers/repo';
import { FreelancerProfileInputSchema } from '@/lib/freelancers/schema';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to manage your freelancer profile.');
  }
  if (user.role !== 'freelancer') {
    return authError(403, 'unauthorized', 'Only freelancer accounts have a directory profile.');
  }
  const profile = await getMyFreelancerProfile(user.id);
  return authJson({ ok: true, profile });
}

export async function PUT(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in to update your freelancer profile.');
  }
  if (user.role !== 'freelancer') {
    return authError(403, 'unauthorized', 'Only freelancer accounts can publish a profile.');
  }

  const parsedBody = await parseJsonBody(request, 16 * 1024);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = FreelancerProfileInputSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Please check your freelancer profile fields.');
  }

  const profile = await upsertFreelancerProfile(user.id, parsed.data);
  return authJson({ ok: true, profile });
}
