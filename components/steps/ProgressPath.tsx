'use client';

import Link from 'next/link';
import { FileCheck2, HelpCircle, ListChecks, PenLine, Puzzle } from 'lucide-react';
import type { WorkflowStep } from '@/lib/store';

interface ProgressPathProps {
  currentStep: WorkflowStep;
  hasAnalysis: boolean;
  onSelectStep: (step: WorkflowStep) => void;
  onScopeGuard?: () => void;
  scopeGuardOpen?: boolean;
  activeStep?: WorkflowStep | null;
  alwaysNavigable?: boolean;
  isPuzzleBoardOpen?: boolean;
}

const STEPS: { step: WorkflowStep; label: string; Icon: typeof PenLine }[] = [
  { step: 1, label: 'Paste', Icon: PenLine },
  { step: 2, label: 'Preview', Icon: ListChecks },
  { step: 3, label: 'Decide', Icon: HelpCircle },
  { step: 4, label: 'Brief', Icon: FileCheck2 },
];

export function ProgressPath({
  currentStep,
  hasAnalysis,
  onSelectStep,
  onScopeGuard,
  scopeGuardOpen = false,
  activeStep = currentStep,
  alwaysNavigable = false,
  isPuzzleBoardOpen = false,
}: ProgressPathProps) {
  return (
    <nav aria-label="Workflow steps" className="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
      {STEPS.map(({ step, label, Icon }, idx) => {
          const isCurrent = step === activeStep && !scopeGuardOpen;
          const canNavigate = alwaysNavigable || step === 1 || hasAnalysis;

        return (
          <div key={step} className="flex items-center gap-1 sm:gap-2">
            {step === 4 ? (
              <>
                {hasAnalysis || isPuzzleBoardOpen ? (
                  <Link
                    href={isPuzzleBoardOpen ? '/studio' : '/studio/gate'}
                    aria-current={isPuzzleBoardOpen ? 'page' : undefined}
                    className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full border px-2.5 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                      isPuzzleBoardOpen
                        ? 'border-forest bg-forest text-cream shadow-xs'
                        : 'border-forest/45 bg-white text-forestDeep shadow-xs hover:border-forest hover:bg-forest hover:text-cream'
                    }`}
                  >
                    <Puzzle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 text-[#B8432F]" aria-hidden="true" />
                    <span>Puzzle board</span>
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-creamSoft/60 px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-medium text-forestDeep/55 cursor-not-allowed"
                  >
                    <Puzzle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    <span>Puzzle board</span>
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="h-[2px] w-1.5 sm:w-5 rounded-full bg-forest/20"
                />
              </>
            ) : null}
            <button
              type="button"
              disabled={!canNavigate}
              onClick={() => canNavigate && onSelectStep(step)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                isCurrent
                  ? 'bg-forest text-cream shadow-sm'
                  : canNavigate
                  ? 'bg-creamSoft text-forestDeep hover:bg-creamSoft/80 cursor-pointer'
                  : 'bg-creamSoft/60 text-forestDeep/55 cursor-not-allowed'
              }`}
            >
              <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{step}.</span>
              <span>{label}</span>
            </button>
            {idx < STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className="h-[2px] w-1.5 sm:w-5 rounded-full bg-forest/20"
              />
            )}
          </div>
        );
      })}
      {onScopeGuard && <div className="flex items-center gap-1 sm:gap-2">
        <span aria-hidden="true" className="h-[2px] w-1.5 sm:w-5 rounded-full bg-forest/20" />
        <button type="button" disabled={!hasAnalysis} onClick={onScopeGuard} aria-current={scopeGuardOpen ? 'step' : undefined}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-40 ${scopeGuardOpen ? 'bg-forest text-cream shadow-sm' : 'bg-creamSoft text-forestDeep hover:bg-forest/10'}`}>5. Scope Guard</button>
      </div>}
    </nav>
  );
}
