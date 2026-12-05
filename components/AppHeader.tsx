'use client';

import { BookOpen, LogOut, RotateCcw } from 'lucide-react';
import { ProgressPath } from '@/components/steps/ProgressPath';
import type { AuthUser } from '@/lib/auth';
import type { WorkflowStep } from '@/lib/store';

interface AppHeaderProps {
  user: AuthUser;
  currentStep: WorkflowStep;
  hasAnalysis: boolean;
  onSelectStep: (step: WorkflowStep) => void;
  onReset: () => void;
  onLogout: () => void;
}

export function AppHeader({
  user,
  currentStep,
  hasAnalysis,
  onSelectStep,
  onReset,
  onLogout,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-forest/15 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-cream shadow-sm">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display text-lg font-semibold tracking-tight text-forestDeep">
              Rhea
            </span>
            <span className="hidden md:inline-block ml-2 font-hand text-base text-coral">
              receipts for every requirement
            </span>
          </div>
        </div>

        <ProgressPath
          currentStep={currentStep}
          hasAnalysis={hasAnalysis}
          onSelectStep={onSelectStep}
        />

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-forest/15 bg-creamSoft px-2.5 py-1 text-xs text-forestDeep">
            <span className="font-medium">{user.name}</span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-forest/80">
              {user.role}
            </span>
          </span>

          {hasAnalysis && (
            <button
              type="button"
              onClick={onReset}
              title="Start a new request"
              className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:bg-creamSoft transition-colors focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">New</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-xl border border-forest/20 bg-cream px-2.5 py-1.5 text-xs font-medium text-forestDeep hover:border-coral hover:text-coral transition-colors focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
