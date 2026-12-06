'use client';

import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Globe, Palette, Sparkles } from 'lucide-react';
import { ArrowRight, Globe, Loader2, Palette, Sparkles } from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import { EMPTY_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import type { ProjectType } from '@/lib/schemas';
import { hasCurrentAnalysis, hasDraftWork, useRheaStore } from '@/lib/store';

const SAMPLES: {
  id: string;
  label: string;
  projectType: ProjectType;
  text: string;
}[] = [
  {
    id: 'vague',
    label: 'Vague request',
    projectType: 'website',
    text: 'Build a modern website quickly. It should have a menu and a contact form.',
  },
  {
    id: 'clear',
    label: 'Fairly clear website',
    projectType: 'website',
    text: 'I need a 5-page website for my bakery by Friday. I will provide the content and photos, and I need a contact form and mobile-friendly layout.',
  },
  {
    id: 'negation',
    label: "With negations ('no blog')",
    projectType: 'website',
    text: 'We want a simple static website with a menu, contact form, no blog, no online payments, and no CMS. Budget is $1500.',
  },
];

export function StepPaste() {
  const prefersReduced = useReducedMotion();
  const text = useRheaStore((s) => s.text);
  const projectType = useRheaStore((s) => s.projectType);
  const setText = useRheaStore((s) => s.setText);
  const setProjectType = useRheaStore((s) => s.setProjectType);
  const runAnalysis = useRheaStore((s) => s.runAnalysis);

  const hasAnalysis = useRheaStore(hasCurrentAnalysis);
  const hasPreviousAnalysis = useRheaStore((s) => s.analysis !== null);
  const websiteRadioRef = useRef<HTMLButtonElement>(null);
  const brandingRadioRef = useRef<HTMLButtonElement>(null);

  function selectProjectTypeWithFocus(next: ProjectType) {
    setProjectType(next);
    if (next === 'website') {
      websiteRadioRef.current?.focus();
    } else {
      brandingRadioRef.current?.focus();
    }
  }

  const canSubmit = text.trim().length > 0;
  const canSubmit = text.trim().length > 0 && text.length <= 8000 && !isAnalyzing;

  function handleAnalyze() {
    const state = useRheaStore.getState();
    if (!canSubmit) return;
    const replacingWork = !hasCurrentAnalysis(state) && hasDraftWork(state);
    if (replacingWork && !window.confirm(
      'Review this changed request? Your previous answers, custom drafts and brief edits will be cleared.'
    )) return;
    // The rules engine is synchronous; no delayed callback can analyze a newer input.
    runAnalysis(replacingWork);
  }

  return (
    <motion.section
      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-12"
    >
      <div className="mb-7">
        <p className="font-hand text-2xl text-coralInk mb-1">Step 1 — Paste the raw request</p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-forestDeep mb-3">
          <SplitText text="Receipts for every requirement." />
        </h1>
        <p className="text-base text-forestDeep/85 max-w-2xl leading-relaxed">
          {pickCopy(STEP_INTROS.paste, 0)}
        </p>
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

      <p className="mb-4 text-xs text-forestDeep/85">
        Your pasted request, quotes and decisions stay in this browser&apos;s current session.
        Optional AI question wording sends only a predefined catalog question, not your request or answers.
        Avoid pasting confidential information.
      </p>
      <div className="paper-card rounded-3xl border border-forest/15 p-5 sm:p-8">
        {/* Project Type Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <span className="text-xs font-mono uppercase tracking-wider text-forestDeep/80">
            Project type
          </span>
          <div
            role="radiogroup"
            aria-label="Project type"
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                selectProjectTypeWithFocus(projectType === 'website' ? 'branding' : 'website');
              }
            }}
            className="inline-flex rounded-xl bg-cream p-1 border border-forest/15"
          >
            <button
              ref={websiteRadioRef}
              type="button"
              role="radio"
              aria-checked={projectType === 'website'}
              tabIndex={projectType === 'website' ? 0 : -1}
              onClick={() => setProjectType('website')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                projectType === 'website'
                  ? 'bg-forest text-cream shadow-sm'
                  : 'text-forestDeep/80 hover:text-forestDeep'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Website</span>
            </button>
            <button
              ref={brandingRadioRef}
              type="button"
              role="radio"
              aria-checked={projectType === 'branding'}
              tabIndex={projectType === 'branding' ? 0 : -1}
              onClick={() => setProjectType('branding')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                projectType === 'branding'
                  ? 'bg-forest text-cream shadow-sm'
                  : 'text-forestDeep/80 hover:text-forestDeep'
              }`}
            >
              <Palette className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logo and branding</span>
            </button>
          </div>
        </div>

        {/* Request Textarea */}
        <label htmlFor="request-input" className="sr-only">
          Client project request
        </label>
        <textarea
          id="request-input"
          rows={6}
          maxLength={8000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EMPTY_STATES[0]}
          className="w-full rounded-2xl border border-forest/20 bg-cream p-4 text-base text-forestDeep placeholder:text-forestDeep/60 leading-relaxed focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 resize-y"
        />

        <p className={`mt-2 text-right font-mono text-[10px] ${text.length >= 8000 ? 'text-coralText' : 'text-forestDeep/55'}`}>
          {text.length.toLocaleString()} / 8,000 characters
        </p>

        {/* Sample Request Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-forestDeep/80 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-coralInk" aria-hidden="true" />
            <span>Try a sample:</span>
          </span>
          {SAMPLES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setProjectType(sample.projectType);
                setText(sample.text);
              }}
              className="rounded-full border border-forest/20 bg-cream px-3 py-1 text-xs font-medium text-forestDeep hover:border-forest hover:bg-forest/5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-forest/15 pt-5">
          <p className="text-xs text-forestDeep/80">
            {hasPreviousAnalysis && !hasAnalysis
              ? 'Request changed. Review it again before opening the brief, or restore the original request.'
              : 'Every Confirmed or Unclear badge cites an exact phrase—never guessed.'}
          </p>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream shadow-sm hover:bg-forestDeep transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <span>{hasAnalysis ? 'Return to review' : 'Review my request'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
