import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { LoginForm } from '@/components/auth/LoginForm';
import { getSession, sanitizeNextPath } from '@/lib/auth/session';

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);
  const user = await getSession();
  if (user && !user.guest) {
    redirect(nextPath);
  }

  return <LoginForm nextPath={nextPath} />;
}
