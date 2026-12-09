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

export const runtime = 'nodejs';

const MAX_BRIEF_STATE_BYTES = 200 * 1024;
const MAX_BRIEFS_PER_USER = 50;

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

  const parsedBody = await parseJsonBody(request, MAX_BRIEF_STATE_BYTES + 4096);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = SaveBriefSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid brief payload.';
    return authError(400, 'invalid_input', firstIssue);
  }

  const stateBytes = Buffer.byteLength(
    JSON.stringify(parsed.data.state ?? null),
    'utf8',
  );
  if (stateBytes > MAX_BRIEF_STATE_BYTES) {
    return authError(400, 'invalid_input', 'Brief state exceeds the 200 KB limit.');
  }

  if (!parsed.data.id) {
    const count = await repo.countBriefsByUserId(user.id);
    if (count >= MAX_BRIEFS_PER_USER) {
      return authError(
        400,
        'invalid_input',
        `You can save up to ${MAX_BRIEFS_PER_USER} briefs.`,
      );
    }
  }

  const brief = await repo.saveBrief({
    _id: parsed.data.id,
    userId: user.id,
    title: parsed.data.title,
    state: parsed.data.state,
  });

  return authJson({ ok: true, brief });
}
