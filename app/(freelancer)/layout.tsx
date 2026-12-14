import type { ReactNode } from 'react';
import { connection } from 'next/server';
import { RoleRefusal } from '@/components/auth/RoleRefusal';
import { FreelancerShell } from '@/components/freelancer/FreelancerShell';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function FreelancerGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  const user = await requireSessionOrRefresh('/freelancer');

  if (user.role !== 'freelancer') {
    return <RoleRefusal requiredRole="freelancer" currentUser={user} />;
  }

  return <FreelancerShell user={user}>{children}</FreelancerShell>;
}
