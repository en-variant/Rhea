import { connection } from 'next/server';
import { ClientProposalsView } from '@/components/MarketplaceViews';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function ClientProposalsPage() {
  await connection();
  await requireSessionOrRefresh('/client/proposals');
  return <ClientProposalsView />;
}
