import type { ReactNode } from 'react';
import { connection } from 'next/server';
import { RoleRefusal } from '@/components/auth/RoleRefusal';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function ClientGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const user = await requireSessionOrRefresh('/client');

  if (user.role !== 'client') {
    return <RoleRefusal requiredRole="client" currentUser={user} />;
  }

  return <>{children}</>;
}
