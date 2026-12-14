'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Link from 'next/link';
import { ChevronRight, FileText, LogIn, LogOut, Menu, MessageSquare, RotateCcw, SlidersHorizontal, Sparkles, UserCircle2, UserPlus, Users } from 'lucide-react';
import { Logo, LogoIcon } from '@/components/Logo';
import { HeaderRow } from '@/components/HeaderRow';
import { ProgressPath } from '@/components/steps/ProgressPath';
import type { AuthUser } from '@/lib/auth';
import type { WorkflowStep } from '@/lib/store';
import { NotificationCenter } from '@/components/NotificationCenter';
import { authFetch } from '@/lib/authFetch';

interface AppHeaderProps {
  user: AuthUser;
  currentStep: WorkflowStep;
  hasAnalysis: boolean;
  canReset: boolean;
  onSelectStep: (step: WorkflowStep) => void;
  onScopeGuard?: () => void;
  scopeGuardOpen?: boolean;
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
  onScopeGuard,
  scopeGuardOpen,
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
      authFetch('/api/conversations')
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
  }, [authFetch, user.guest]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const logoutLabel = user.guest ? 'Exit guest' : 'Sign out';
  const logoutPendingLabel = user.guest ? 'Exiting guest mode…' : 'Signing out…';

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
            onScopeGuard={onScopeGuard}
            scopeGuardOpen={scopeGuardOpen}
          />
        }
        actions={
          <div className="flex items-center gap-2">
            {!user.guest && <NotificationCenter authFetch={authFetch} user={user} />}
            <HeaderActionsMenu
            user={user}
            unreadCount={unreadCount}
            canReset={canReset}
            onReset={onReset}
            onRequestSignOut={() => {
              setLogoutError(null);
              setLogoutDialogOpen(true);
            }}
            aiConsent={aiConsent}
            aiEnabled={aiEnabled}
            onSetAiEnabled={onSetAiEnabled}
          /></div>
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
            {user.guest
              ? 'Are you sure you want to exit guest mode?'
              : 'Are you sure you want to sign out?'}
          </h2>
          <p id="signout-description" className="mt-2 text-sm leading-relaxed text-forestDeep/80">
            {user.guest
              ? 'Your guest session will end, and you can start a new one at any time.'
              : 'You can sign back in to continue working in your Rhea notebook.'}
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
              {loggingOut ? logoutPendingLabel : logoutLabel}
            </button>
          </div>
        </div>
      </dialog>
    </header>
  );
}

interface HeaderActionsMenuProps {
  user: AuthUser;
  unreadCount: number;
  canReset: boolean;
  onReset: () => void;
  onRequestSignOut: () => void;
  aiConsent: 'unset' | 'accepted' | 'declined';
  aiEnabled: boolean;
  onSetAiEnabled: (enabled: boolean) => void;
}

const menuContainerVariants = {
  hidden: {
    opacity: 0,
    scale: 0.86,
    y: -10,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 460,
      damping: 30,
      mass: 0.72,
      staggerChildren: 0.032,
      delayChildren: 0.04,
    },
  },
};

const menuItemVariants = {
  hidden: { opacity: 0, y: 6, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function FloatingMenuTriggerIcon({ open, reduced }: { open: boolean; reduced: boolean | null }) {
  const transition = reduced ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 28 };
  return (
    <span className="relative flex h-4 w-4 flex-col items-center justify-center" aria-hidden="true">
      <motion.span
        animate={open ? { y: 0, rotate: 45 } : { y: -4.5, rotate: 0 }}
        transition={transition}
        className="absolute h-[1.75px] w-4 rounded-full bg-current"
      />
      <motion.span
        animate={open ? { opacity: 0, scaleX: 0.3 } : { opacity: 1, scaleX: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.14 }}
        className="absolute h-[1.75px] w-4 rounded-full bg-current"
      />
      <motion.span
        animate={open ? { y: 0, rotate: -45 } : { y: 4.5, rotate: 0 }}
        transition={transition}
        className="absolute h-[1.75px] w-4 rounded-full bg-current"
      />
    </span>
  );
}

function HeaderActionsMenu({
  user,
  unreadCount,
  canReset,
  onReset,
  onRequestSignOut,
  aiConsent,
  aiEnabled,
  onSetAiEnabled,
}: HeaderActionsMenuProps) {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const rowClass =
    'flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#14352A] transition-colors hover:bg-[#EFE6D0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A]';

  function closeMenu() {
    setOpen(false);
    setPreferencesOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <motion.button
        ref={triggerRef}
        type="button"
        aria-label="Menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        whileHover={prefersReduced ? undefined : { scale: 1.04 }}
        whileTap={prefersReduced ? undefined : { scale: 0.94 }}
        onClick={() => {
          if (open) {
            closeMenu();
          } else {
            setOpen(true);
          }
        }}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F1E3] cursor-pointer ${
          open
            ? 'border-[#14352A] bg-[#14352A] text-[#FBF8F1]'
            : 'border-[#14352A]/20 bg-[#FBF8F1] text-[#14352A] hover:bg-[#EFE6D0]'
        }`}
      >
        <FloatingMenuTriggerIcon open={open} reduced={prefersReduced} />
      </motion.button>

      {open && (
        <motion.div
          id={menuId}
          role="menu"
          aria-label="Account and page actions"
          variants={prefersReduced ? undefined : menuContainerVariants}
          initial={prefersReduced ? false : 'hidden'}
          animate="visible"
          className="origin-top-right absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-[#14352A]/15 bg-[#FBF8F1] p-1.5 shadow-xl"
        >
          <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
            {user.guest ? (
              <div
                role="menuitem"
                aria-disabled="true"
                tabIndex={-1}
                className="flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-[#14352A]/70"
              >
                <UserCircle2 className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
                <span>Guest account</span>
              </div>
            ) : (
              <Link
                href="/account"
                role="menuitem"
                aria-label={`Account: ${user.name}, ${user.role}`}
                onClick={closeMenu}
                className={rowClass}
              >
                <UserCircle2 className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{user.name}</span>
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#1F4D3A]">
                  {user.role}
                </span>
              </Link>
            )}
          </motion.div>

          <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
            <Link href="/freelancers" role="menuitem" onClick={closeMenu} className={rowClass}>
              <Users className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
              <span>Find freelancers</span>
            </Link>
          </motion.div>

          <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
            <Link href="/inbox" role="menuitem" onClick={closeMenu} className={rowClass}>
              <MessageSquare className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
              <span className="flex-1">Inbox &amp; chat</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-[#B8432F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              ) : null}
            </Link>
          </motion.div>

          <Link href="/freelancers" role="menuitem" onClick={closeMenu} className={rowClass}>
            <Users className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
            <span>Find freelancers</span>
          </Link>
          {!user.guest && user.role === 'client' && (
            <Link href="/client/proposals" role="menuitem" onClick={closeMenu} className={rowClass}>
              <FileText className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
              <span>Proposals</span>
            </Link>
          )}
          <Link href="/inbox" role="menuitem" onClick={closeMenu} className={rowClass}>
            <MessageSquare className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
            <span className="flex-1">Inbox &amp; chat</span>
            {unreadCount > 0 ? (
              <span className="rounded-full bg-[#B8432F] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            ) : null}
          </Link>

          {user.guest && (
            <>
              <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
                <Link href="/login" role="menuitem" onClick={closeMenu} className={rowClass}>
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Sign in</span>
                </Link>
              </motion.div>
              <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
                <Link href="/register" role="menuitem" onClick={closeMenu} className={rowClass}>
                  <UserPlus className="h-4 w-4 shrink-0 text-[#1F4D3A]" aria-hidden="true" />
                  <span>Create account</span>
                </Link>
              </motion.div>
            </>
          )}

          <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
            <button
              type="button"
              role="menuitem"
              aria-expanded={preferencesOpen}
              onClick={() => setPreferencesOpen((value) => !value)}
              className={`${rowClass} justify-between`}
            >
              <span className="flex items-center gap-3">
                <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Preferences</span>
              </span>
              <ChevronRight
                className={`h-4 w-4 shrink-0 transition-transform duration-200 ${preferencesOpen ? 'rotate-90' : ''}`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence initial={false}>
              {preferencesOpen && (
                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                  transition={{ duration: prefersReduced ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="mx-2 mb-1 rounded-xl border border-[#14352A]/10 bg-[#EFE6D0]/60 p-2 text-xs text-[#14352A]">
                    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
                      <span className="inline-flex items-center gap-2">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        AI questions
                      </span>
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
                    {aiConsent !== 'accepted' && (
                      <p className="mt-2 text-xs text-[#14352A]/70">
                        Choose “Use AI” on Review to enable this option.
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {canReset && (
            <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu();
                  onReset();
                }}
                className={rowClass}
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>New request</span>
              </button>
            </motion.div>
          )}

          <div className="my-1 border-t border-[#14352A]/10" />
          <motion.div variants={prefersReduced ? undefined : menuItemVariants}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                closeMenu();
                onRequestSignOut();
              }}
              className="flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#C84331] transition-colors hover:bg-[#FF6F59]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A]"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{user.guest ? 'Exit guest' : 'Sign out'}</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
