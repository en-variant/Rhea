'use client';

import { useCallback, useEffect, useState } from 'react';
import { AppHeader } from '@/components/AppHeader';
import { BrandLoader } from '@/components/BrandLoader';
import { LandingExperience } from '@/components/LandingExperience';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import { StepBrief } from '@/components/steps/StepBrief';
import { StepDecide } from '@/components/steps/StepDecide';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

export default function HomePage() {
  const [brandAnimationComplete, setBrandAnimationComplete] = useState(false);
  const user = useRheaStore((s) => s.user);
  const authChecked = useRheaStore((s) => s.authChecked);
  const currentStep = useRheaStore((s) => s.currentStep);
  const analysis = useRheaStore((s) => s.analysis);
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const setUser = useRheaStore((s) => s.setUser);
  const setAuthChecked = useRheaStore((s) => s.setAuthChecked);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const resetFlow = useRheaStore((s) => s.resetFlow);
  const completeBrandAnimation = useCallback(() => setBrandAnimationComplete(true), []);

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
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) {
      throw new Error('Sign out request failed.');
    }
    setUser(null);
    resetFlow();
  }

  return (
    <div className={currentStep === 3 ? 'grid h-dvh grid-rows-[auto_1fr] overflow-hidden' : 'relative flex min-h-screen flex-col'}>
      {currentStep !== 3 && <ThreeBackdrop step={user ? currentStep : 0} />}

      {!authChecked || !brandAnimationComplete ? (
        <BrandLoader onComplete={completeBrandAnimation} />
      ) : !user ? (
        <LandingExperience onSuccess={(signedInUser) => setUser(signedInUser)} />
      ) : (
        <>
          <AppHeader
            user={user}
            currentStep={currentStep}
            hasAnalysis={analysis !== null}
            canReset={analysis !== null || text.length > 0 || projectType !== 'website'}
            onSelectStep={setCurrentStep}
            onReset={resetFlow}
            onLogout={handleLogout}
          />
          <main className={currentStep === 3 ? 'relative z-10 min-h-0 overflow-hidden' : 'relative z-10 flex-1 overflow-x-hidden'}>
            {currentStep === 1 && <StepPaste />}
            {currentStep === 2 && <StepReview />}
            {currentStep === 3 && <StepDecide />}
            {currentStep === 4 && <StepBrief />}
          </main>
        </>
      )}
    </div>
  );
}
