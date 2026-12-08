import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import WorkspaceClient from '@/components/WorkspaceClient';
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/auth';

export const instant = false;

export default async function WorkspacePage() {
  const cookieStore = await cookies();
  const user = verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value,
  );
  if (!user) redirect('/choose');
  if (user.role === 'freelancer') {
    redirect('/choose?freelancer=launching-soon');
  }

  return <WorkspaceClient user={user} />;
}
