import { connection } from 'next/server';
import { RoleRefusal } from '@/components/auth/RoleRefusal';
import { FreelancerHome } from '@/components/freelancer/FreelancerHome';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function FreelancerHomePage() {
  await connection();
  const user = await requireSessionOrRefresh('/freelancer');

  if (user.role !== 'freelancer') {
    return <RoleRefusal requiredRole="freelancer" currentUser={user} />;
  }

  return <FreelancerHome user={user} />;
}
