'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogOut, RotateCcw, Settings2, Sparkles, UserCircle2 } from 'lucide-react';
import { Logo, LogoIcon } from '@/components/Logo';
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
      <div className="site-container flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2.5 md:flex-nowrap sm:py-3">
        <button
          type="button"
          onClick={() => {
            setLogoutError(null);
            setLogoutDialogOpen(true);
          }}
          className="flex items-center gap-2.5 min-w-0 rounded-lg transition-colors hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest cursor-pointer"
        >
          <span aria-hidden="true" className="sm:hidden">
            <LogoIcon size={32} />
          </span>
          <span aria-hidden="true" className="hidden sm:block">
            <Logo variant="light" width={132} />
          </span>
          <div aria-hidden="true" className="hidden items-baseline gap-2 min-w-0 xl:flex">
            <span className="hidden 2xl:inline-block font-hand text-base text-coralInk truncate">
              receipts for every requirement
            </span>
          </div>
          <span className="sr-only">Open sign-out confirmation</span>
        </button>

        <div className="order-3 md:order-2 w-full md:w-auto flex justify-center shrink-0">
          <ProgressPath
            currentStep={currentStep}
            hasAnalysis={hasAnalysis}
            onSelectStep={onSelectStep}
          />
        </div>

        <div className="order-2 md:order-3 flex items-center gap-2 shrink-0">
          {user.guest ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-creamSoft px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-forestDeep">
                Guest
              </span>
              <Link
                href="/login"
                className="inline-flex items-center rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="hidden sm:inline-flex items-center rounded-xl bg-forest px-2.5 py-1.5 text-xs font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Create account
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
            <Link
              href="/account"
              className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <UserCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Account</span>
            </Link>
          )}

          <details ref={optionsDetailsRef} className="group relative">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
              <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Options</span>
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
            className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:border-coral hover:text-coralInk transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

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
