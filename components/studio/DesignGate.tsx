'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/AuthPrimitives';
import { HandUnderline } from '@/components/HandUnderline';
import { useRheaStore } from '@/lib/store';
import {
  getStudioLevel,
  setStudioLevel,
  type StudioKnowledgeLevel,
} from '@/lib/studio/level';
import { useDesignStore } from '@/lib/studio/store';
import { StudioNavigation } from './StudioNavigation';

const LEVEL_OPTIONS: ReadonlyArray<{
  value: StudioKnowledgeLevel;
  title: string;
  description: string;
}> = [
  {
    value: 'new',
    title: 'I am new to this',
    description: 'We will walk you through every part, step by step.',
  },
  {
    value: 'basic',
    title: 'I know the basics',
    description: 'A short tour of the main parts.',
  },
  {
    value: 'expert',
    title: 'I know what I want',
    description: 'No tour. Go straight in.',
  },
];

export function DesignGate() {
  const router = useRouter();
  const savedAt = useDesignStore((s) => s.doc?.savedAt);
  const setCurrentStep = useRheaStore((s) => s.setCurrentStep);
  const setDesignSkipped = useRheaStore((s) => s.setDesignSkipped);
  const appendBoardLog = useRheaStore((s) => s.appendBoardLog);

  const [level, setLevel] = useState<StudioKnowledgeLevel>(() =>
    getStudioLevel(),
  );

  useEffect(() => {
    if (savedAt) {
      router.replace('/studio');
    }
  }, [savedAt, router]);

  const handleStart = () => {
    setStudioLevel(level);
    setDesignSkipped(false);
    router.push('/studio');
  };

  const handleSkip = () => {
    appendBoardLog({
      topicId: 'design',
      from: 'empty',
      to: 'confirmed',
      source: 'client',
      note: 'skipped',
      at: new Date().toISOString(),
    });
    setDesignSkipped(true);
    setCurrentStep(4);
    router.push('/workspace');
  };

  const handleDecideLater = () => {
    setCurrentStep(4);
    router.push('/workspace');
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const next = LEVEL_OPTIONS[(idx + 1) % LEVEL_OPTIONS.length];
      setLevel(next.value);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev =
        LEVEL_OPTIONS[(idx - 1 + LEVEL_OPTIONS.length) % LEVEL_OPTIONS.length];
      setLevel(prev.value);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      setLevel(LEVEL_OPTIONS[idx].value);
    }
  };

  return (
    <div className="min-h-dvh bg-cream text-forestDeep">
      <StudioNavigation />

      <main className="min-h-[calc(100dvh-65px)] bg-cream text-forestDeep flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl rounded-2xl border border-forest/15 bg-creamSoft/60 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="space-y-2">
          <h1 className="font-serif text-2xl sm:text-3xl text-forestDeep">
            Questions done. Want to <HandUnderline>sketch</HandUnderline> how your site could look?
          </h1>
          <p className="text-sm text-forestDeep/80">
            This is optional. It helps your designer see what you imagine.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-forestDeep">
            How comfortable are you with websites?
          </h2>
          <div
            role="radiogroup"
            aria-label="How comfortable are you with websites?"
            className="grid gap-3"
          >
            {LEVEL_OPTIONS.map((opt, idx) => {
              const checked = level === opt.value;
              return (
                <div
                  key={opt.value}
                  role="radio"
                  aria-checked={checked}
                  tabIndex={checked ? 0 : -1}
                  onClick={() => setLevel(opt.value)}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  className={`rounded-2xl border p-4 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
                    checked
                      ? 'border-forest bg-white ring-2 ring-forest'
                      : 'border-forest/15 bg-white/70 hover:border-forest/40'
                  }`}
                >
                  <p className="text-sm font-semibold text-forestDeep">
                    {opt.title}
                  </p>
                  <p className="mt-0.5 text-xs text-forestDeep/75">
                    {opt.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button variant="primary" onClick={handleStart}>
            Start designing
          </Button>
          <Button variant="ghost" onClick={handleSkip}>
            Skip this part
          </Button>
          <button
            type="button"
            onClick={handleDecideLater}
            className="text-xs font-medium text-forest underline cursor-pointer px-2 py-2"
          >
            Decide later from the brief page
          </button>
        </div>
      </div>
      </main>
    </div>
  );
}
