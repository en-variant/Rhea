'use client';

import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { useOptionalAuth } from '@/components/auth/AuthProvider';

export function StudioNavigation() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  return (
    <header className="shrink-0 border-b border-forest/15 bg-cream text-forestDeep">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-5">
        <Link href="/workspace" aria-label="Rhea workspace">
          <Logo variant="light" width={88} />
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1">
          <Link href="/workspace" className="rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-forest/8 sm:px-3 sm:text-sm">
            Workspace
          </Link>
          <Link href="/freelancers" className="rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-forest/8 sm:px-3 sm:text-sm">
            Find freelancers
          </Link>
          {user && !user.guest ? (
            <>
              <Link href="/inbox" className="rounded-xl px-2.5 py-2 text-xs font-medium hover:bg-forest/8 sm:px-3 sm:text-sm">
                Messages
              </Link>
              <Link href="/account" className="hidden rounded-xl border border-forest/20 px-3 py-2 text-sm font-medium hover:bg-forest/5 sm:inline-flex">
                Account
              </Link>
            </>
          ) : (
            <Link href="/login" className="rounded-xl border border-forest/20 px-3 py-2 text-xs font-medium hover:bg-forest/5 sm:text-sm">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
