import { connection } from 'next/server';
import { AccountView } from '@/components/auth/AccountView';
import { requireSessionOrRefresh } from '@/lib/auth/session';

export const instant = false;

export default async function AccountPage() {
  await connection();
  const user = await requireSessionOrRefresh('/account');
  return <AccountView initialUser={user} />;
}
