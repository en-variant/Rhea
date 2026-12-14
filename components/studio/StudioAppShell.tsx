'use client';

import type { ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ProgressPath } from '@/components/steps/ProgressPath';
import { useRheaStore, type WorkflowStep } from '@/lib/store';
import { StudioNavigation } from './StudioNavigation';

export function StudioAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentStep = useRheaStore((state) => state.currentStep);
  const analysis = useRheaStore((state) => state.analysis);
  const setCurrentStep = useRheaStore((state) => state.setCurrentStep);
  const isPuzzleBoardOpen = pathname === '/studio';

  const selectWorkflowStep = (step: WorkflowStep) => {
    setCurrentStep(step);
    router.push('/workspace');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-cream text-forestDeep lg:h-dvh lg:overflow-hidden">
      <div className="relative z-50 shrink-0">
        <StudioNavigation />
        <div className="border-b border-forest/15 bg-creamSoft/70 px-2 py-1.5 sm:px-4">
          <ProgressPath
            currentStep={currentStep}
            activeStep={isPuzzleBoardOpen ? null : currentStep}
            hasAnalysis={analysis !== null}
            alwaysNavigable
            isPuzzleBoardOpen={isPuzzleBoardOpen}
            onSelectStep={selectWorkflowStep}
          />
        </div>
      </div>
      <main className="relative flex flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
        {children}
      </main>
    </div>
  );
}
