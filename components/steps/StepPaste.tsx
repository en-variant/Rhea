'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Globe, Palette, Sparkles } from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import HoldToSubmit from '@/components/HoldToSubmit';
import PaperSwap from '@/components/PaperSwap';
import { EMPTY_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import RM from '@/lib/rhea-motion';
import type { ProjectType } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

const SAMPLES: Record<ProjectType, { id: string; label: string; text: string }[]> = {
  website: [
    {
      id: 'vague',
      label: 'Vague request',
      text: 'Build a modern website quickly. It should have a menu and a contact form.',
    },
    {
      id: 'clear',
      label: 'Fairly clear website',
      text: 'I need a 5-page website for my bakery by Friday. I will provide the content and photos, and I need a contact form and mobile-friendly layout.',
    },
    {
      id: 'negation',
      label: "With negations ('no blog')",
      text: 'We want a simple static website with a menu, contact form, no blog, no online payments, and no CMS. Budget is $1500.',
    },
  ],
  branding: [
    {
      id: 'vague',
      label: 'Vague request',
      text: 'I need a modern logo and branding for my café as soon as possible.',
    },
    {
      id: 'clear',
      label: 'Fairly clear branding',
      text: 'I need a primary logo and a wordmark for my bakery by Friday. Please deliver SVG and transparent PNG files, a colour palette, and two revision rounds.',
    },
    {
      id: 'negation',
      label: "With negations ('no tagline')",
      text: 'We need a simple logo for our café, just one logo, no tagline and no source files. PNG only. Budget is $300.',
    },
  ],
};

export function StepPaste() {
  const prefersReduced = useReducedMotion();
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const setText = useRheaStore((s) => s.setText);
  const setProjectType = useRheaStore((s) => s.setProjectType);
  const runAnalysis = useRheaStore((s) => s.runAnalysis);

  const requestRef = useRef<HTMLTextAreaElement>(null);
  const swapRef = useRef<{ swap: (update: () => void) => Promise<void> } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const canSubmit = text.trim().length > 0 && text.length <= 8000 && !isAnalyzing;

  function handleAnalyze() {
    if (!canSubmit) return;
    if (prefersReduced) {
      runAnalysis();
      return;
    }

    setIsAnalyzing(true);
    setTimeout(() => {
      runAnalysis();
      setIsAnalyzing(false);
    }, 420);
  }

  function changeProjectType(nextType: ProjectType) {
    if (nextType === projectType) return;
    void swapRef.current?.swap(() => setProjectType(nextType));
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12"
    >
      <div className="background-media-scope mb-7 rounded-3xl px-4 py-4 sm:px-6 sm:py-5">
        <BackgroundMedia />
        <div className="relative z-10">
          <p className="font-hand text-2xl text-coralText mb-1">Step 1 — Paste the raw request</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-forestDeep mb-3">
            <SplitText text="Receipts for every requirement." />
          </h1>
          <p className="text-base text-forestDeep/80 max-w-2xl leading-relaxed">
            {pickCopy(STEP_INTROS.paste, 0)}
          </p>
        </div>
      </div>

      <div className="paper-card rounded-3xl border border-forest/15 p-5 sm:p-8">
        {/* Project Type Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span className="text-xs font-mono uppercase tracking-wider text-forestDeep/70">
            Project type
          </span>
          <div
            role="radiogroup"
            aria-label="Project type"
            className="project-type-track max-w-full rounded-xl bg-cream p-1 border border-forest/15"
            data-project-type={projectType}
          >
            <span className="project-type-indicator" aria-hidden="true" />
            <button
              type="button"
              role="radio"
              aria-checked={projectType === 'website'}
              onClick={() => changeProjectType('website')}
              data-interactive-motion-surface=""
              className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
                projectType === 'website'
                  ? 'text-cream'
                  : 'text-forestDeep/75 hover:text-forestDeep'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Website</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={projectType === 'branding'}
              onClick={() => changeProjectType('branding')}
              data-interactive-motion-surface=""
              className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg px-2 sm:px-3.5 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
                projectType === 'branding'
                  ? 'text-cream'
                  : 'text-forestDeep/75 hover:text-forestDeep'
              }`}
            >
              <Palette className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logo and branding</span>
            </button>
          </div>
        </div>

        <PaperSwap ref={swapRef}>
          {/* Request Textarea */}
          <label htmlFor="request-input" className="sr-only">
            Client project request
          </label>
          <textarea
            ref={requestRef}
            id="request-input"
            rows={6}
            maxLength={8000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={EMPTY_STATES[0]}
            className="w-full rounded-2xl border border-forest/20 bg-cream p-4 text-base text-forestDeep placeholder:text-forestDeep/45 leading-relaxed focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 resize-y"
          />

          <p className={`mt-2 text-right font-mono text-[10px] ${text.length >= 8000 ? 'text-coralText' : 'text-forestDeep/55'}`}>
            {text.length.toLocaleString()} / 8,000 characters
          </p>

          {/* Sample Request Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-forestDeep/70 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-coral" aria-hidden="true" />
              <span>Try a sample:</span>
            </span>
            {SAMPLES[projectType].map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  if (requestRef.current) {
                    void RM.typeInto(requestRef.current, sample.text, { cps: 110 });
                  }
                }}
                className="rounded-full border border-forest/20 bg-cream px-3 py-1 text-xs font-medium text-forestDeep hover:border-forest hover:bg-forest/5 transition-colors focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>

          {/* Footer CTA */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-forest/15 pt-5">
            <p className="text-xs text-forestDeep/70">
              Every Confirmed or Unclear badge cites an exact phrase—never guessed.
            </p>

            <div className="flex flex-col items-center gap-1 sm:items-end">
              <HoldToSubmit
                duration={900}
                disabled={text.trim().length === 0 || text.length > 8000}
                busy={isAnalyzing}
                onComplete={handleAnalyze}
                icon={<ArrowRight className="w-4 h-4" aria-hidden="true" />}
                className="hold-submit--review"
              >
                Review my request
              </HoldToSubmit>
              <span className="text-[10px] text-forestDeep/55">Press and hold to review</span>
            </div>
          </div>
        </PaperSwap>
      </div>
    </motion.section>
  );
}
