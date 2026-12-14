import { connection } from 'next/server';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { ProjectsView } from '@/components/MarketplaceViews';

export const instant = false;

export default async function FreelancerProjectsPage() {
  await connection();
  await requireSessionOrRefresh('/freelancer/projects');
  return <ProjectsView />;
}
