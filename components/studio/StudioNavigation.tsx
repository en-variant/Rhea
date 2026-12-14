'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import { ArrowRight, Hammer, Search } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { AppHeader } from '@/components/AppHeader';
import { useOptionalAuth } from '@/components/auth/AuthProvider';
import { useWorkspaceTransition } from '@/components/TransitionProvider';
import { useRheaStore } from '@/lib/store';

type NavigationAction = 'workspace' | 'freelancers' | 'signin' | null;

export function StudioNavigation() {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const router = useRouter();
  const currentStep = useRheaStore((s) => s.currentStep);
  const analysis = useRheaStore((s) => s.analysis);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const resetFlow = useRheaStore((s) => s.resetFlow);
  const aiConsent = useRheaStore((s) => s.aiConsent);
  const aiEnabled = useRheaStore((s) => s.aiEnabled);
  const setAiEnabled = useRheaStore((s) => s.setAiEnabled);
  const startWorkspaceTransition = useWorkspaceTransition();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeAction, setActiveAction] = useState<NavigationAction>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  if (user) {
    return (
      <AppHeader
        user={user}
        currentStep={currentStep}
        hasAnalysis={analysis !== null}
        canReset={analysis !== null || text.length > 0 || projectType !== 'website'}
        onSelectStep={(step) => {
          setCurrentStep(step);
          router.push('/workspace');
        }}
        onReset={() => {
          resetFlow();
          router.push('/workspace');
        }}
        onLogout={async () => {
          if (auth?.logout) {
            await auth.logout();
          } else {
            await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
          }
          router.push('/');
        }}
        aiConsent={aiConsent}
        aiEnabled={aiEnabled}
        onSetAiEnabled={setAiEnabled}
      />
    );
  }

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    [],
  );

  function navigate(
    event: MouseEvent<HTMLAnchorElement>,
    action: Exclude<NavigationAction, null>,
    delay: number,
    destination: () => void,
  ) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    if (activeAction) return;
    if (prefersReducedMotion) {
      destination();
      return;
    }

    setActiveAction(action);
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setActiveAction(null);
      destination();
    }, delay);
  }

  const actionClass =
    'inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-forestDeep transition-colors hover:bg-forest/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:px-3 sm:text-sm';

  return (
    <header className="shrink-0 border-b border-forest/15 bg-cream text-forestDeep">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-5">
        <Link href="/workspace" aria-label="Rhea workspace">
          <Logo variant="light" width={110} />
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1">
          <Link
            href="/workspace"
            aria-busy={activeAction === 'workspace'}
            onClick={(event) =>
              navigate(event, 'workspace', 480, startWorkspaceTransition)
            }
            className={actionClass}
          >
            <span className="relative inline-flex h-5 w-5 shrink-0 items-end justify-center overflow-hidden">
              <motion.span
                aria-hidden="true"
                animate={
                  activeAction === 'workspace' && !prefersReducedMotion
                    ? { rotate: [0, 28, -38, -22, 0], y: [0, -4, 2, 0, 0] }
                    : { rotate: 0, y: 0 }
                }
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: '75% 80%' }}
              >
                <Hammer className="h-4 w-4 text-[#1A3C2B]" />
              </motion.span>
              {activeAction === 'workspace' ? (
                <>
                  <span className="absolute bottom-0 left-0.5 h-1 w-3 rounded-sm bg-[#1A3C2B]/75" />
                  <motion.span
                    className="absolute bottom-1 left-0.5 h-2.5 w-2.5 rounded-full border border-coral"
                    initial={{ opacity: 0, scale: 0.2 }}
                    animate={{ opacity: [0, 0, 1, 0], scale: [0.2, 0.2, 1.35, 1.8] }}
                    transition={{ duration: 0.48, ease: 'easeOut' }}
                  />
                </>
              ) : null}
            </span>
            <span className="min-w-0 overflow-hidden whitespace-nowrap">Workspace</span>
          </Link>
          <Link
            href="/freelancers"
            aria-busy={activeAction === 'freelancers'}
            onClick={(event) =>
              navigate(event, 'freelancers', 520, () =>
                router.push('/freelancers'),
              )
            }
            className={`${actionClass} ${
              activeAction === 'freelancers'
                ? 'bg-[#1A3C2B]/10 ring-1 ring-[#1A3C2B]/25'
                : ''
            }`}
          >
            <Search
              className={`h-4 w-4 shrink-0 ${
                activeAction === 'freelancers'
                  ? 'animate-search-sweep text-[#1A3C2B]'
                  : 'text-[#1A3C2B]/60'
              }`}
              aria-hidden="true"
            />
            <AnimatedButtonLabel
              idleText="Find freelancers"
              activeText="Searching…"
              isActive={activeAction === 'freelancers'}
            />
          </Link>
          <Link
            href="/login"
              aria-busy={activeAction === 'signin'}
              onClick={(event) =>
                navigate(event, 'signin', 380, () => router.push('/login'))
              }
              className="group inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#D5D0C3] bg-[#FAF6EC] px-3 py-2 text-xs font-medium text-[#1A3C2B] transition-colors hover:bg-[#EFE9DA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:text-sm"
            >
              <span className="min-w-0 overflow-hidden whitespace-nowrap">Sign in</span>
              <motion.span
                aria-hidden="true"
                animate={
                  activeAction === 'signin' && !prefersReducedMotion
                    ? { x: [0, -6, 4, 0], opacity: [0.4, 1, 1, 1] }
                    : { x: 0, opacity: 0.7 }
                }
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.span>
            </Link>
        </nav>
      </div>
    </header>
  );
}
