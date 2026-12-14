'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Logo } from '@/components/Logo';
import { NotificationCenter } from '@/components/NotificationCenter';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import type { AuthUser } from '@/lib/auth';

const NAV_ITEMS = [
  { href: '/freelancer', label: 'Home', exact: true },
  { href: '/freelancer/find-work', label: 'Find work', exact: false },
  { href: '/freelancer/proposals', label: 'My proposals', exact: false },
  { href: '/freelancer/projects', label: 'Projects', exact: false },
  { href: '/inbox', label: 'Messages', exact: false },
  { href: '/freelancer/profile', label: 'Profile', exact: false },
] as const;

export function FreelancerShell({
  user,
  children,
}: {
  user: AuthUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { authFetch, setUser } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      setUser(null);
      router.replace('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="relative isolate min-h-dvh bg-cream/90 text-forestDeep">
      <ThreeBackdrop step={1} />
      <header className="sticky top-0 z-30 border-b border-forest/15 bg-cream/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/freelancer" className="shrink-0">
              <Logo variant="light" width={96} />
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Freelancer navigation">
              {NAV_ITEMS.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-forest text-cream'
                        : 'text-forestDeep hover:bg-forest/8'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {!user.guest && <NotificationCenter authFetch={authFetch} user={user} />}

            <div className="relative hidden md:block" onKeyDown={event => { if (event.key === 'Escape') setAccountOpen(false); }}>
              <button type="button" aria-label="Account menu" aria-expanded={accountOpen}
                onClick={() => setAccountOpen(open => !open)}
                className="grid size-11 place-items-center rounded-full border border-forest/20 bg-cream text-forestDeep">
                {accountOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
              {accountOpen && <>
                <button type="button" tabIndex={-1} aria-label="Close account menu" className="fixed inset-0 z-10 cursor-default" onClick={() => setAccountOpen(false)} />
                <div className="absolute right-0 top-14 z-20 w-56 rounded-2xl border border-forest/15 bg-cream p-2 shadow-xl">
                  <Link href="/account" onClick={() => setAccountOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium hover:bg-forest/5">
                    <User size={18} /> <span className="truncate">{user.name}</span>
                  </Link>
                  <button type="button" disabled={signingOut} onClick={() => void handleLogout()} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-coralInk hover:bg-coral/10">
                    <LogOut size={18} /> {signingOut ? 'Signing out...' : 'Sign out'}
                  </button>
                </div>
              </>}
            </div>

            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-forest/20 bg-cream text-forestDeep md:hidden cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-forest/15 bg-cream px-4 py-3 md:hidden">
            <nav className="grid gap-1" aria-label="Mobile freelancer navigation">
              {NAV_ITEMS.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active ? 'bg-forest text-cream' : 'text-forestDeep hover:bg-forest/8'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-forest/10 pt-3">
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-forest/20 px-3 py-2 text-sm font-medium text-forestDeep"
                >
                  Account ({user.name})
                </Link>
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void handleLogout()}
                  className="rounded-xl border border-forest/20 px-3 py-2 text-sm font-medium text-forestDeep cursor-pointer"
                >
                  {signingOut ? 'Signing out...' : 'Sign out'}
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </div>
    </div>
  );
}
