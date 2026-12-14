import { connection } from 'next/server';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { FreelancerProposalsView } from '@/components/MarketplaceViews';

export const instant = false;

export default async function FreelancerProposalsPage() {
  await connection();
  await requireSessionOrRefresh('/freelancer/proposals');
  return <FreelancerProposalsView />;
}
