'use client';

import { AppHeader } from '@/components/AppHeader';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import { StepBrief } from '@/components/steps/StepBrief';
import { StepDecide } from '@/components/steps/StepDecide';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import { useLayoutEffect } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { ClientScopeGuard } from '@/components/ClientScopeGuard';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';
import { aiRequestHash } from '@/lib/ai/requestHash';
import { fetchAiQuestions } from '@/lib/ai/browser';

interface AuthenticatedWorkspaceProps {
  user: AuthUser;
  onLogout: () => Promise<void>;
  onNewProject?: () => void;
  projectToolbar?: React.ReactNode;
}

export default function AuthenticatedWorkspace({
  user,
  onLogout,
  onNewProject,
  projectToolbar,
}: AuthenticatedWorkspaceProps) {
  const [scopeGuardOpen, setScopeGuardOpen] = useState(false);
  const currentStep = useRheaStore((state) => state.currentStep);
  const analysis = useRheaStore((state) => state.analysis);
  const text = useRheaStore((state) => state.text);
  const projectType = useRheaStore((state) => state.projectType);
  const setCurrentStep = useRheaStore((state) => state.setCurrentStep);
  const resetFlow = useRheaStore((state) => state.resetFlow);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
  const rate = useRheaStore((state) => state.rate);
  const setRate = useRheaStore((state) => state.setRate);
  const aiConsent = useRheaStore((state) => state.aiConsent);
  const aiEnabled = useRheaStore((state) => state.aiEnabled);
  const startAiQuestions = useRheaStore((state) => state.startAiQuestions);
  const completeAiQuestions = useRheaStore((state) => state.completeAiQuestions);
  const cancelAiQuestions = useRheaStore((state) => state.cancelAiQuestions);
  const setAiEnabled = useRheaStore((state) => state.setAiEnabled);
  const requestHash = useMemo(() => analysis ? aiRequestHash(analysis.text, analysis.projectType) : null, [analysis]);

  useEffect(() => {
    if (!analysis || !requestHash || aiConsent !== 'accepted' || !aiEnabled) return;
    if (!startAiQuestions(requestHash)) return;
    const controller = new AbortController();
    void fetchAiQuestions(analysis, requestHash, controller.signal).then((result) => {
      if (!controller.signal.aborted) completeAiQuestions(requestHash, result.status, result.questions, result.source, result.message);
    });
    return () => {
      controller.abort();
      cancelAiQuestions(requestHash);
    };
  }, [analysis, aiConsent, aiEnabled, requestHash, startAiQuestions, completeAiQuestions, cancelAiQuestions]);

  useLayoutEffect(() => {
    setUser(user);
    setAuthChecked(true);
    if (user.role === 'freelancer' && user.hourlyRate && !rate) {
      setRate({
        hourly: user.hourlyRate.amount,
        currency: user.hourlyRate.currency === 'INR' ? 'INR' : 'USD',
      });
    }
  }, [rate, setAuthChecked, setRate, setUser, user]);

  return (
    <div
      className={
        currentStep === 3
          ? 'grid h-dvh grid-rows-[auto_1fr] overflow-hidden'
          : 'relative flex min-h-screen flex-col'
      }
    >
      {currentStep !== 3 && currentStep !== 4 && (
        <ThreeBackdrop step={currentStep} />
      )}
      <div className="sticky top-0 z-30">
      <AppHeader
        user={user}
        currentStep={currentStep}
        hasAnalysis={analysis !== null}
        canReset={analysis !== null || text.length > 0 || projectType !== 'website'}
        onSelectStep={step => { setScopeGuardOpen(false); setCurrentStep(step); }}
        onScopeGuard={user.role === 'client' && !user.guest ? () => { setCurrentStep(4); setScopeGuardOpen(true); } : undefined}
        scopeGuardOpen={currentStep === 4 && scopeGuardOpen}
        onReset={() => { setScopeGuardOpen(false); (onNewProject ?? resetFlow)(); }}
        onLogout={onLogout}
        aiConsent={aiConsent}
        aiEnabled={aiEnabled}
        onSetAiEnabled={setAiEnabled}
      />
      {projectToolbar}
      </div>
      <main
        className={
          currentStep === 3
            ? 'relative z-10 min-h-0 overflow-hidden'
            : 'relative z-10 flex-1 overflow-x-clip'
        }
      >
        {currentStep === 1 && <StepPaste />}
        {currentStep === 2 && <StepReview />}
        {currentStep === 3 && <StepDecide />}
        {currentStep === 4 && (scopeGuardOpen && user.role === 'client' && !user.guest
          ? <ClientScopeGuard user={user} mode="manage" />
          : <><StepBrief />{user.role === 'client' && !user.guest && <ClientScopeGuard user={user} mode="approved" onManage={() => setScopeGuardOpen(true)} />}</>)}
      </main>
    </div>
  );
}
