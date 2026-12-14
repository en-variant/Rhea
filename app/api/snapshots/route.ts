import type { NextRequest } from 'next/server';
import {
  authError,
  authJson,
  parseJsonBody,
  validateOriginAndContentType,
} from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import {
  createBriefSnapshot,
  listBriefSnapshotsForUser,
} from '@/lib/snapshots/repo';
import {
  CreateSnapshotInputSchema,
  MAX_SNAPSHOT_STATE_BYTES,
} from '@/lib/snapshots/schema';

export async function GET(request: NextRequest) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(401, 'unauthorized', 'Sign in with an account to view snapshots.');
  }
  if (user.role !== 'client') {
    return authError(403, 'unauthorized', 'Only client accounts have brief snapshots.');
  }
  const briefKey = request.nextUrl.searchParams.get('briefKey') ?? undefined;
  const snapshots = await listBriefSnapshotsForUser(user.id, briefKey);
  return authJson({ ok: true, snapshots });
}

export async function POST(request: NextRequest) {
  const originError = validateOriginAndContentType(request);
  if (originError) return originError;

  const user = await getSessionFromRequest(request);
  if (!user || user.guest) {
    return authError(
      401,
      'unauthorized',
      'Create an account to save immutable brief snapshots.',
    );
  }
  if (user.role !== 'client') {
    return authError(403, 'unauthorized', 'Only client accounts can save brief snapshots.');
  }
  if (user.role !== 'client') {
    return authError(403, 'unauthorized', 'Only client accounts can create brief snapshots.');
  }

  const parsedBody = await parseJsonBody(request, MAX_SNAPSHOT_STATE_BYTES + 8192);
  if (!parsedBody.ok) return parsedBody.response;

  const parsed = CreateSnapshotInputSchema.safeParse(parsedBody.data);
  if (!parsed.success) {
    return authError(400, 'invalid_input', 'Invalid brief snapshot payload.');
  }

  const created = await createBriefSnapshot(user.id, parsed.data);
  if (!created.ok) {
    return authError(created.status, 'invalid_input', created.error);
  }

  return authJson({ ok: true, snapshot: created.snapshot }, { status: 201 });
}
