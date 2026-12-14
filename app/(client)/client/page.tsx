import { connection } from 'next/server';
import WorkspaceClient from '@/components/WorkspaceClient';
import { RoleRefusal } from '@/components/auth/RoleRefusal';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function ClientHomePage() {
  await connection();
  const user = await requireSessionOrRefresh('/client');

  if (user.role !== 'client') {
    return <RoleRefusal requiredRole="client" currentUser={user} />;
  }

  return <WorkspaceClient user={user} />;
}
