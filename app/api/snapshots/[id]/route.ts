import type { NextRequest } from 'next/server';
import { authError, authJson } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { getBriefSnapshotById } from '@/lib/snapshots/repo';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id || !id.trim()) {
    return authError(400, 'invalid_input', 'Missing snapshot id.');
  }
  const user = await getSessionFromRequest(request);
  const result = await getBriefSnapshotById(id.trim(), user?.id ?? null);
  if (!result.ok) {
    return authError(result.status, 'unauthorized', result.error);
  }
  return authJson({ ok: true, snapshot: result.snapshot });
}
