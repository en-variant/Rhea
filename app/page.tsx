'use client';

import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { AppHeader } from '@/components/AppHeader';
import { AuthScreen } from '@/components/AuthScreen';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import { StepBrief } from '@/components/steps/StepBrief';
import { StepDecide } from '@/components/steps/StepDecide';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

export default function HomePage() {
  const user = useRheaStore((s) => s.user);
  const authChecked = useRheaStore((s) => s.authChecked);
  const currentStep = useRheaStore((s) => s.currentStep);
  const analysis = useRheaStore((s) => s.analysis);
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
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    setUser(null);
    resetFlow();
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

        {!authChecked ? (
          <main
            id="main-content"
            className="relative z-10 flex flex-1 items-center justify-center p-6"
          >
            <p className="font-mono text-xs text-forestDeep/80">Opening Rhea notebook…</p>
          </main>
        ) : !user ? (
          <main id="main-content" className="relative z-10 flex flex-1 flex-col">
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
