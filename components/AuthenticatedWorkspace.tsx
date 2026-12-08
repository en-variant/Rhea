'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { motionVariants, useMotionOk } from '@/lib/motion';
import { AppHeader } from '@/components/AppHeader';
import { ThreeBackdrop } from '@/components/anim/ThreeBackdrop';
import { StepBrief } from '@/components/steps/StepBrief';
import { StepDecide } from '@/components/steps/StepDecide';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import { useLayoutEffect } from 'react';
import { useEffect, useMemo } from 'react';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';
import { aiRequestHash } from '@/lib/ai/requestHash';
import { fetchAiQuestions } from '@/lib/ai/browser';

interface AuthenticatedWorkspaceProps {
  user: AuthUser;
  onLogout: () => Promise<void>;
}

export default function AuthenticatedWorkspace({
  user,
  onLogout,
}: AuthenticatedWorkspaceProps) {
  const currentStep = useRheaStore((state) => state.currentStep);
  const motionOk = useMotionOk();
  const analysis = useRheaStore((state) => state.analysis);
  const text = useRheaStore((state) => state.text);
  const projectType = useRheaStore((state) => state.projectType);
  const setCurrentStep = useRheaStore((state) => state.setCurrentStep);
  const resetFlow = useRheaStore((state) => state.resetFlow);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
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
      completeAiQuestions(requestHash, result.status, result.questions);
    });
    return () => {
      controller.abort();
      cancelAiQuestions(requestHash);
    };
  }, [analysis, aiConsent, aiEnabled, requestHash, startAiQuestions, completeAiQuestions, cancelAiQuestions]);

  useLayoutEffect(() => {
    setUser(user);
    setAuthChecked(true);
  }, [setAuthChecked, setUser, user]);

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
      <AppHeader
        user={user}
        currentStep={currentStep}
        hasAnalysis={analysis !== null}
        canReset={analysis !== null || text.length > 0 || projectType !== 'website'}
        onSelectStep={setCurrentStep}
        onReset={resetFlow}
        onLogout={onLogout}
        aiConsent={aiConsent}
        aiEnabled={aiEnabled}
        onSetAiEnabled={setAiEnabled}
      />
      <main
        className={
          currentStep === 3
            ? 'relative z-10 min-h-0 overflow-hidden'
            : 'relative z-10 flex-1 overflow-x-hidden'
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentStep}
            initial={motionOk ? motionVariants.stepChange.initial : { opacity: 0 }}
            animate={motionVariants.stepChange.animate}
            exit={motionOk ? motionVariants.stepChange.exit : { opacity: 0 }}
            transition={motionOk ? motionVariants.stepChange.transition : { duration: 0 }}
            className={currentStep === 3 ? 'h-full min-h-0' : 'w-full'}
          >
            {currentStep === 1 && <StepPaste />}
            {currentStep === 2 && <StepReview />}
            {currentStep === 3 && <StepDecide />}
            {currentStep === 4 && <StepBrief />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
