'use client';

import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AppHeader } from '@/components/AppHeader';
import { AuthScreen } from '@/components/AuthScreen';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import { StepBrief } from '@/components/steps/StepBrief';
import { StepDecide } from '@/components/steps/StepDecide';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import type { AuthUser } from '@/lib/auth';
import { hasCurrentAnalysis, hasDraftWork, useRheaStore } from '@/lib/store';

export default function HomePage() {
  const user = useRheaStore((s) => s.user);
  const authChecked = useRheaStore((s) => s.authChecked);
  const currentStep = useRheaStore((s) => s.currentStep);
  const hasAnalysis = useRheaStore(hasCurrentAnalysis);
  const canReset = useRheaStore((s) => s.analysis !== null || s.text.length > 0 || s.projectType !== 'website');
  const [loggingOut, setLoggingOut] = useState(false);
  const setUser = useRheaStore((s) => s.setUser);
  const setAuthChecked = useRheaStore((s) => s.setAuthChecked);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const resetFlow = useRheaStore((s) => s.resetFlow);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: AuthUser | null }) => {
        if (!cancelled) {
          setUser(data.user ?? null);
          setAuthChecked(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setAuthChecked(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [setUser, setAuthChecked]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setUser(null);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Local workflow is already cleared even if the network fails.
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-forest focus:px-4 focus:py-2 focus:text-xs focus:font-medium focus:text-cream focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-forestDeep"
        >
          Skip to main content
        </a>

        <ThreeBackdrop step={user ? currentStep : 0} />

        {!authChecked || loggingOut ? (
          <main
            id="main-content"
            className="relative z-10 flex flex-1 items-center justify-center p-6"
          >
            <p className="font-mono text-xs text-forestDeep/80">Opening Rhea notebook…</p>
          </main>
        ) : !user ? (
          <main id="main-content" className="relative z-10 flex flex-1 flex-col">
            <AuthScreen onSuccess={(signedInUser) => setUser(signedInUser)} />
    <div className={currentStep === 3 ? 'grid h-dvh grid-rows-[auto_1fr] overflow-hidden' : 'relative flex min-h-screen flex-col'}>
      {currentStep !== 3 && <ThreeBackdrop step={user ? currentStep : 0} />}

      {!authChecked ? (
        <main className="relative z-10 flex flex-1 items-center justify-center p-6">
          <p className="font-mono text-xs text-forestDeep/70">Opening Rhea notebook…</p>
        </main>
      ) : !user ? (
        <main className="relative z-10 flex flex-1 flex-col">
          <AuthScreen onSuccess={(signedInUser) => setUser(signedInUser)} />
        </main>
      ) : (
        <>
          <AppHeader
            user={user}
            currentStep={currentStep}
            hasAnalysis={analysis !== null}
            onSelectStep={setCurrentStep}
            onReset={resetFlow}
            onLogout={() => void handleLogout()}
          />
          <main className={currentStep === 3 ? 'relative z-10 min-h-0 overflow-hidden' : 'relative z-10 flex-1 overflow-x-hidden'}>
            {currentStep === 1 && <StepPaste />}
            {currentStep === 2 && <StepReview />}
            {currentStep === 3 && <StepDecide />}
            {currentStep === 4 && <StepBrief />}
          </main>
        ) : (
          <>
            <AppHeader
              user={user}
              currentStep={currentStep}
              hasAnalysis={hasAnalysis}
              canReset={canReset}
              onSelectStep={setCurrentStep}
              onReset={() => {
                const state = useRheaStore.getState();
                if ((!hasDraftWork(state) && !state.text.trim()) ||
                  window.confirm('Start a new request? Your request, answers and draft edits will be cleared.')) {
                  resetFlow();
                }
              }}
              onLogout={() => void handleLogout()}
            />
            <main id="main-content" className="relative z-10 flex-1">
              {currentStep === 1 && <StepPaste />}
              {currentStep === 2 && <StepReview />}
              {currentStep === 3 && <StepDecide />}
              {currentStep === 4 && <StepBrief />}
            </main>
          </>
        )}
      </div>
    </MotionConfig>
  );
}
