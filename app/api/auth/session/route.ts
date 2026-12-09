import type { NextRequest } from 'next/server';
import { authJson } from '@/lib/auth/http';
import { getAuthRepo } from '@/lib/auth/repo';
import { getSessionFromRequest } from '@/lib/auth/session';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const [user, repo] = await Promise.all([
    getSessionFromRequest(request),
    getAuthRepo(),
  ]);

  return authJson({
    ok: true,
    user,
    accountsAvailable: Boolean(repo),
  });
}
