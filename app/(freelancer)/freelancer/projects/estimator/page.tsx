import { connection } from 'next/server';
import { RoleRefusal } from '@/components/auth/RoleRefusal';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { EstimatorWorkspace } from '@/components/freelancer/EstimatorWorkspace';

export const instant = false;
export default async function FreelancerEstimatorPage() {
  await connection();
  const user = await requireSessionOrRefresh('/freelancer/projects/estimator');
  if (user.role !== 'freelancer') return <RoleRefusal requiredRole="freelancer" currentUser={user} />;
  return <EstimatorWorkspace user={user} />;
}
