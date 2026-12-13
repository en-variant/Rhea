'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogIn, LogOut, MessageSquare, RotateCcw, Settings2, Sparkles, UserCircle2, UserPlus } from 'lucide-react';
import { Logo, LogoIcon } from '@/components/Logo';
import { HeaderRow } from '@/components/HeaderRow';
import { ProgressPath } from '@/components/steps/ProgressPath';
import type { AuthUser } from '@/lib/auth';
import type { WorkflowStep } from '@/lib/store';

interface AppHeaderProps {
  user: AuthUser;
  currentStep: WorkflowStep;
  hasAnalysis: boolean;
  canReset: boolean;
  onSelectStep: (step: WorkflowStep) => void;
  onReset: () => void;
  onLogout: () => Promise<void>;
  aiConsent?: 'unset' | 'accepted' | 'declined';
  aiEnabled?: boolean;
  onSetAiEnabled?: (enabled: boolean) => void;
}

export function AppHeader({
  user,
  currentStep,
  hasAnalysis,
  canReset,
  onSelectStep,
  onReset,
  onLogout,
  aiConsent = 'unset',
  aiEnabled = false,
  onSetAiEnabled = () => {},
}: AppHeaderProps) {
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user.guest) return;
    let cancelled = false;
    const loadUnread = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetch('/api/conversations')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { ok?: boolean; unreadTotal?: number } | null) => {
          if (!cancelled && data?.ok && typeof data.unreadTotal === 'number') {
            setUnreadCount(data.unreadTotal);
          }
        })
        .catch(() => {});
    };
    loadUnread();
    const id = window.setInterval(loadUnread, 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [user.guest]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const optionsDetailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const details = optionsDetailsRef.current;
      if (details?.open && !details.contains(e.target as Node)) {
        details.open = false;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && optionsDetailsRef.current?.open) {
        optionsDetailsRef.current.open = false;
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (logoutDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!logoutDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [logoutDialogOpen]);

  async function confirmLogout() {
    setLogoutError(null);
    setLoggingOut(true);
    try {
      await onLogout();
      setLogoutDialogOpen(false);
    } catch {
      setLogoutError('Could not sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-forest/15 bg-cream/95">
      <HeaderRow
        logo={
          <button
            type="button"
            onClick={() => {
              setLogoutError(null);
              setLogoutDialogOpen(true);
            }}
            className="flex shrink-0 items-center gap-2 rounded-lg px-1 py-0.5 transition-colors hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest cursor-pointer"
          >
            <span aria-hidden="true" className="sm:hidden">
              <LogoIcon size={32} />
            </span>
            <span aria-hidden="true" className="hidden sm:block">
              <Logo variant="light" width={120} />
            </span>
            <div aria-hidden="true" className="hidden items-baseline gap-2 2xl:flex">
              <span className="font-hand text-base text-coralInk whitespace-nowrap">
                receipts for every requirement
              </span>
            </div>
            <span className="sr-only">Open sign-out confirmation</span>
          </button>
        }
        progress={
          <ProgressPath
            currentStep={currentStep}
            hasAnalysis={hasAnalysis}
            onSelectStep={onSelectStep}
          />
        }
        actions={
          <>
            {user.guest ? (
              <>
                <span
                  aria-label="Guest"
                  className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-creamSoft px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-forestDeep"
                >
                  <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Guest</span>
                </span>
                <Link
                  href="/login"
                  aria-label="Sign in"
                  className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Sign in</span>
                </Link>
                <Link
                  href="/register"
                  aria-label="Create account"
                  className="inline-flex items-center gap-1 rounded-xl bg-forest px-2.5 py-1.5 text-xs font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest whitespace-nowrap"
                >
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">Create account</span>
                </Link>
              </>
            ) : (
              <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-creamSoft px-2.5 py-1 text-xs text-forestDeep">
                <span className="font-medium max-w-[7.5rem] truncate">{user.name}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-forest">
                  {user.role}
                </span>
              </span>
            )}

            {!user.guest && (
              <>
                <Link
                  href="/inbox"
                  aria-label="Inbox"
                  className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Inbox</span>
                  {unreadCount > 0 ? (
                    <span className="rounded-full bg-[#B8432F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href="/account"
                  aria-label="Account"
                  className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Account</span>
                </Link>
              </>
            )}

            <details className="group relative">
              <summary
                aria-label="Options"
                className="inline-flex cursor-pointer list-none items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden xl:inline">Options</span>
                <ChevronDown className="h-3 w-3" aria-hidden="true" />
              </summary>
              <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl border border-forest/20 bg-cream p-4 shadow-xl">
                <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium text-forestDeep">
                  <span className="inline-flex items-center gap-2"><Sparkles className="h-4 w-4" aria-hidden="true" />AI questions</span>
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="AI questions"
                    checked={aiEnabled}
                    disabled={aiConsent !== 'accepted'}
                    onChange={(event) => onSetAiEnabled(event.target.checked)}
                    className="h-4 w-4 accent-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                  />
                </label>
                {aiConsent !== 'accepted' && <p className="mt-2 text-xs text-forestDeep/70">Choose “Yes, ask the AI” on Review to enable this option.</p>}
              </div>
            </details>

            {canReset && (
              <button
                type="button"
                onClick={onReset}
                title="Start a new request"
                aria-label="Start a new request"
                className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">New</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setLogoutError(null);
                setLogoutDialogOpen(true);
              }}
              aria-label="Sign out"
              className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:border-coral hover:text-coralInk transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Sign out</span>
            </button>
          </>
        }
      />

      <dialog
        ref={dialogRef}
        aria-labelledby="signout-title"
        aria-describedby="signout-description"
        aria-busy={loggingOut}
        className="signout-dialog m-auto w-[calc(100%-2rem)] max-w-md border-0 bg-transparent p-0 text-forestDeep"
        onCancel={(event) => {
          event.preventDefault();
          if (!loggingOut) setLogoutDialogOpen(false);
        }}
      >
        <div className="signout-dialog__panel paper-card rounded-3xl border border-forest/15 bg-creamSoft p-6 shadow-2xl sm:p-8">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-coral/15 text-coralInk">
            <LogOut className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2
            id="signout-title"
            className="font-display text-2xl font-semibold tracking-tight text-forestDeep"
          >
            Are you sure you want to sign out?
          </h2>
          <p id="signout-description" className="mt-2 text-sm leading-relaxed text-forestDeep/80">
            You can sign back in to continue working in your Rhea notebook.
          </p>
          {logoutError && (
            <p role="alert" className="mt-4 rounded-xl border border-coral/40 bg-coral/15 px-3.5 py-2 text-sm text-forestDeep">
              {logoutError}
            </p>
          )}
          <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              disabled={loggingOut}
              onClick={() => setLogoutDialogOpen(false)}
              className="rounded-xl border border-forest/20 bg-cream px-4 py-2.5 text-sm font-medium text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void confirmLogout()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-coralInk px-4 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {loggingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </div>
      </dialog>
    </header>
  );
}
