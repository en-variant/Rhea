'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Logo } from '@/components/Logo';
import { NotificationCenter } from '@/components/NotificationCenter';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import type { AuthUser } from '@/lib/auth';
import { clearFreelancerGuestStorage } from '@/lib/freelancer-guest-storage';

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
  const [signOutDialogOpen, setSignOutDialogOpen] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!accountOpen) return;

    function onOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) {
        setAccountOpen(false);
      }
    }

    function onEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    }

    document.addEventListener('pointerdown', onOutsidePointer);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointer);
      document.removeEventListener('keydown', onEscape);
    };
  }, [accountOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (signOutDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!signOutDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [signOutDialogOpen]);

  function requestSignOut() {
    setSignOutError(null);
    setMobileOpen(false);
    setAccountOpen(false);
    setSignOutDialogOpen(true);
  }

  async function confirmSignOut() {
    setSigningOut(true);
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) {
        throw new Error('Sign out request failed.');
      }
      if (user.guest) clearFreelancerGuestStorage(user.id);
      setUser(null);
      router.replace('/');
    } catch {
      setSignOutError('Could not sign out. Please try again.');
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
            <button
              type="button"
              disabled={signingOut}
              onClick={requestSignOut}
              aria-label="Open sign-out confirmation"
              className="shrink-0 rounded-lg transition-colors hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest disabled:opacity-60"
            >
              <Logo variant="light" width={96} />
            </button>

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

            <div ref={accountMenuRef} className="relative hidden md:block">
              <button
                ref={accountButtonRef}
                type="button"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                aria-controls={accountOpen ? 'freelancer-account-menu' : undefined}
                onClick={() => setAccountOpen((open) => !open)}
                className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                {accountOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
              </button>
              {accountOpen && (
                <div id="freelancer-account-menu" className="absolute right-0 top-full z-40 mt-2 w-56 rounded-2xl border border-forest/15 bg-cream p-2 shadow-xl">
                  <Link
                    href="/account"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-forestDeep hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-forest"
                  >
                    <User className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.name}</span>
                  </Link>
                  <div className="my-1 border-t border-forest/15" />
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={requestSignOut}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-coralInk hover:bg-coral/10 focus-visible:outline-2 focus-visible:outline-forest disabled:opacity-60"
                  >
                    <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
                  </button>
                </div>
              )}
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
                  onClick={requestSignOut}
                  className="rounded-xl border border-forest/20 px-3 py-2 text-sm font-medium text-forestDeep cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="freelancer-signout-title"
        aria-describedby="freelancer-signout-description"
        aria-busy={signingOut}
        className="freelancer-signout-dialog m-auto w-[calc(100%-2rem)] max-w-md border-0 bg-transparent p-0 text-[#153022]"
        onCancel={(event) => {
          event.preventDefault();
          if (!signingOut) setSignOutDialogOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && !signingOut) {
            setSignOutDialogOpen(false);
          }
        }}
      >
        <div className="rounded-3xl border border-[#153022]/15 bg-[#FAF6EC] p-6 shadow-2xl sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="freelancer-signout-title"
                className="font-display text-2xl font-semibold tracking-tight text-[#153022]"
              >
                Sign out of Freelancer demo?
              </h2>
              <p
                id="freelancer-signout-description"
                className="mt-2 text-sm leading-relaxed text-[#153022]/80"
              >
                You will exit the Freelancer workspace and return to the start page.
              </p>
            </div>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => setSignOutDialogOpen(false)}
              aria-label="Close sign-out confirmation"
              className="rounded-lg p-1.5 text-[#153022]/70 transition-colors hover:bg-[#153022]/8 hover:text-[#153022] disabled:opacity-60"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {signOutError && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#153022]/20 bg-white px-3.5 py-2 text-sm text-[#153022]"
            >
              {signOutError}
            </p>
          )}
          <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              disabled={signingOut}
              onClick={() => setSignOutDialogOpen(false)}
              className="rounded-xl border border-[#153022]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#153022] transition-colors hover:bg-[#153022]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#153022] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void confirmSignOut()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#153022] px-4 py-2.5 text-sm font-medium text-[#FAF6EC] transition-colors hover:bg-[#10251B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#153022] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {signingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
