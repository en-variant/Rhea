import { connection } from 'next/server';
import WorkspaceClient from '@/components/WorkspaceClient';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function WorkspacePage() {
  // Cookies can be available during runtime prefetching. Session expiry
  // must be checked against the clock only on the actual request.
  await connection();
  const user = await requireSessionOrRefresh('/workspace');

  return <WorkspaceClient user={user} />;
}
