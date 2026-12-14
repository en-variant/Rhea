'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button, Card } from '@/components/ui/AuthPrimitives';
import type { AuthUser, UserRole } from '@/lib/auth';

export function RoleRefusal({
  requiredRole,
  currentUser,
}: {
  requiredRole: UserRole;
  currentUser: AuthUser;
}) {
  const isForFreelancer = requiredRole === 'freelancer';
  const returnHref = currentUser.role === 'freelancer' ? '/freelancer' : '/workspace';
  const returnLabel =
    currentUser.role === 'freelancer'
      ? 'Go to freelancer home'
      : 'Go to client workspace';

  return (
    <div className="min-h-dvh bg-cream px-4 py-12 text-forestDeep sm:px-6">
      <div className="mx-auto max-w-lg">
        <div className="mb-8 flex justify-center">
          <Logo variant="light" width={116} />
        </div>
        <Card tone="cream" className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-coral/35 bg-coral/10 px-3 py-1 font-mono text-xs font-medium text-coralText">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Access restricted (403)</span>
          </div>

          <h1 className="font-display text-2xl font-semibold text-forestDeep">
            {isForFreelancer
              ? 'This area is for freelancer accounts'
              : 'This area is for client accounts'}
          </h1>

          <p className="text-sm leading-relaxed text-forestDeep/85">
            You are signed in as{' '}
            <strong className="font-semibold text-forestDeep">
              {currentUser.name}
            </strong>{' '}
            ({currentUser.role}).{' '}
            {isForFreelancer
              ? 'Client and freelancer areas are kept separate so your briefs and proposals stay private.'
              : 'Client project drafts, briefs and studio designs are private to client accounts.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href={returnHref}>
              <Button variant="primary">{returnLabel}</Button>
            </Link>
            <Link href="/account">
              <Button variant="secondary">Account settings</Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
