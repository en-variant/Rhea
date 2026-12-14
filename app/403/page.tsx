import Link from 'next/link';
import { connection } from 'next/server';
import { ShieldAlert } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button, Card } from '@/components/ui/AuthPrimitives';
import { getSession, homePathForRole } from '@/lib/auth/session';

export const instant = false;

export default async function ForbiddenPage() {
  await connection();
  const user = await getSession();
  const homeHref = user ? homePathForRole(user.role) : '/login';
  const homeLabel =
    user?.role === 'freelancer'
      ? 'Go to freelancer home'
      : user?.role === 'client'
        ? 'Go to client workspace'
        : 'Sign in';

  return (
    <main className="min-h-dvh bg-cream px-4 py-12 text-forestDeep sm:px-6">
      <div className="mx-auto max-w-lg">
        <div className="mb-8 flex justify-center">
          <Logo variant="light" width={116} />
        </div>
        <Card tone="cream" className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/10 px-3 py-1 font-mono text-xs font-medium text-coralText">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>403 · Access restricted</span>
          </div>
          <h1 className="font-display text-2xl font-semibold text-forestDeep">
            That area is not for this account
          </h1>
          <p className="text-sm leading-relaxed text-forestDeep/85">
            Client and freelancer spaces are separated so drafts, briefs and proposals stay private to their owner.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={homeHref}>
              <Button variant="primary">{homeLabel}</Button>
            </Link>
            <Link href="/account">
              <Button variant="secondary">Account settings</Button>
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
