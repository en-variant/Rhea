import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { SaveBriefSchema } from '@/lib/auth/schemas';
import { getSessionFromRequest } from '@/lib/auth/session';

const MAX_BRIEF_STATE_BYTES = 200 * 1024;
const MAX_BRIEFS_PER_USER = 50;
const MAX_CLIENT_PROJECT_BYTES = 512 * 1024;

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to view saved briefs.');
  }

  const repo = await getAuthRepo();
  if (!repo) {
    return authError(
      503,
      'disabled',
      'Accounts are unavailable right now. You can continue as a guest.',
    );
  }

  const briefs = await repo.listBriefsByUserId(user.id);
  return authJson({ ok: true, briefs });
}

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to save briefs.');
  }

  const repo = await getAuthRepo();
  if (!repo) {
    return authError(
      503,
      'disabled',
      'Accounts are unavailable right now. You can continue as a guest.',
    );
  }

  const parsedBody = await parseJsonBody(request, MAX_CLIENT_PROJECT_BYTES + 4096);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = SaveBriefSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid brief payload.';
    return authError(400, 'invalid_input', firstIssue);
  }

  if (parsed.data.ownerId && parsed.data.ownerId !== user.id) {
    return authError(403, 'unauthorized', 'This project belongs to another account.');
  }
  const stateBytes = Buffer.byteLength(
    JSON.stringify(parsed.data.state ?? null),
    'utf8',
  );
  const isClientProject = !!parsed.data.state && typeof parsed.data.state === 'object' &&
    'kind' in parsed.data.state && parsed.data.state.kind === 'client-project-v1';
  const isFreelancerImport = !!parsed.data.state && typeof parsed.data.state === 'object' &&
    'kind' in parsed.data.state && parsed.data.state.kind === 'freelancer-import-v1';
  if (isClientProject && (user.role !== 'client' || parsed.data.ownerId !== user.id)) {
    return authError(403, 'unauthorized', 'Only the owner can save a client project.');
  }
  if (isFreelancerImport && user.role !== 'freelancer') {
    return authError(403, 'unauthorized', 'Only freelancer accounts can save imported briefs.');
  }
  const maxBytes = isClientProject ? MAX_CLIENT_PROJECT_BYTES : MAX_BRIEF_STATE_BYTES;
  if (stateBytes > maxBytes) {
    return authError(400, 'invalid_input', `Project state exceeds the ${maxBytes / 1024} KB limit.`);
  }

  const existing = parsed.data.id
    ? (await repo.listBriefsByUserId(user.id)).some((brief) => brief._id === parsed.data.id)
    : false;
  if (!existing) {
    const count = await repo.countBriefsByUserId(user.id);
    if (count >= MAX_BRIEFS_PER_USER) {
      return authError(
        400,
        'invalid_input',
        `You can save up to ${MAX_BRIEFS_PER_USER} briefs.`,
      );
    }
  }

  try {
    const brief = await repo.saveBrief({
      _id: parsed.data.id,
      userId: user.id,
      title: parsed.data.title,
      state: parsed.data.state,
    });
    return authJson({ ok: true, brief });
  } catch (cause) {
    if (cause instanceof Error && cause.message.includes('another user brief')) {
      return authError(403, 'unauthorized', 'This project belongs to another account.');
    }
    throw cause;
  }
}
