import { connection } from 'next/server';
import { requireSessionOrRefresh } from '@/lib/auth/session';
import { FindWorkView } from '@/components/MarketplaceViews';

export const instant = false;

export default async function FindWorkPage() {
  await connection();
  await requireSessionOrRefresh('/freelancer/find-work');
  return <FindWorkView />;
}
