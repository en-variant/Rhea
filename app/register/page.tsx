import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { getSession, sanitizeNextPath } from '@/lib/auth/session';

export const instant = false;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; role?: string | string[] }>;
}) {
  await connection();
  const params = await searchParams;
  const nextPath = sanitizeNextPath(
    typeof params.next === 'string' ? params.next : undefined,
  );
  const initialRole = params.role === 'freelancer' ? 'freelancer' : 'client';
  const user = await getSession();
  if (user && !user.guest) {
    redirect(nextPath);
  }

  return <RegisterForm nextPath={nextPath} initialRole={initialRole} />;
}
