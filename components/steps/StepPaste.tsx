'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Globe, Loader2, Palette, Sparkles } from 'lucide-react';
import { RightArrowIcon } from '@/components/RightArrowIcon';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import { EMPTY_STATES, LOADING_LINES, STEP_INTROS, pickCopy } from '@/lib/copy';
import type { ProjectType } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';

const SAMPLES: Record<ProjectType, Array<{
  id: string;
  label: string;
  text: string;
}>> = {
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
      label: 'Vague branding request',
      text: 'Create a memorable logo and brand identity for my business.',
    },
    {
      id: 'clear',
      label: 'Fairly clear brand brief',
      text: 'Create a logo and visual identity for my bakery by Friday. Include a color palette, typography, and files for print and web.',
    },
    {
      id: 'negation',
      label: "With constraints ('no mascots')",
      text: 'Design a logo and brand identity with a wordmark and icon. Use warm colors, no mascots, no gradients, and include editable vector files.',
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

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingLineIdx, setLoadingLineIdx] = useState(0);
  const optionRefs = useRef<Record<ProjectType, (HTMLButtonElement | null)[]>>({
    website: [],
    branding: [],
  });

  const canSubmit = text.trim().length > 0 && text.length <= 8000 && !isAnalyzing;
  const reducedMotion = prefersReduced ?? false;

  function renderProjectTypeOptions(faceType: ProjectType) {
    const options: { type: ProjectType; label: string; Icon: typeof Globe }[] = [
      { type: 'website', label: 'Website', Icon: Globe },
      { type: 'branding', label: 'Logo and branding', Icon: Palette },
    ];

    return (
      <div role="radiogroup" aria-label="Project type" className="inline-flex rounded-xl bg-cream p-1 border border-forest/15">
        {options.map(({ type, label, Icon }, index) => {
          const selected = faceType === type;
          return (
            <motion.button
              key={type}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              ref={(node) => { optionRefs.current[faceType][index] = node; }}
              onClick={() => {
                setProjectType(type);
                if (type !== faceType) {
                  window.requestAnimationFrame(() => {
                    optionRefs.current[type][index]?.focus();
                  });
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                  event.preventDefault();
                  const nextType = type === 'website' ? 'branding' : 'website';
                  setProjectType(nextType);
                  window.requestAnimationFrame(() => {
                    optionRefs.current[nextType][nextType === 'website' ? 0 : 1]?.focus();
                  });
                }
              }}
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,opacity] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-forest cursor-pointer ${
                selected
                  ? 'text-cream'
                  : 'text-forestDeep/75 hover:bg-coral/15 hover:text-forestDeep'
              }`}
            >
              {selected && (
                <motion.span
                  layoutId={`project-type-indicator-${faceType}`}
                  initial={false}
                  transition={reducedMotion ? { duration: 0.1 } : { type: 'spring', stiffness: 400, damping: 34, mass: 0.8 }}
                  className="absolute inset-0 rounded-lg bg-forest shadow-sm"
                  aria-hidden="true"
                />
              )}
              <motion.span
                animate={{ scale: selected ? 1 : 0.9 }}
                transition={reducedMotion ? { duration: 0.1 } : { type: 'spring', stiffness: 400, damping: 34, mass: 0.8 }}
                className="relative z-10 flex"
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.span>
              <span className="relative z-10">{label}</span>
            </motion.button>
          );
        })}
      </div>
    );
  }

  function handleAnalyze() {
    if (!canSubmit) return;
    if (prefersReduced) {
      runAnalysis();
      return;
    }

    setIsAnalyzing(true);
    setLoadingLineIdx((prev) => (prev + 1) % LOADING_LINES.length);
    setTimeout(() => {
      runAnalysis();
      setIsAnalyzing(false);
    }, 420);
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
        <div className="mb-5" role="group" aria-label="Project type card">
          <div
            className="relative h-32 w-full sm:h-28"
            style={{ perspective: 1200 }}
          >
            <motion.div
              initial={false}
              animate={{ rotateY: reducedMotion ? 0 : projectType === 'branding' ? 180 : 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.6,
                ease: [0.4, 0.2, 0.2, 1],
              }}
              className="relative h-full w-full"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {(['website', 'branding'] as const).map((faceType) => {
                const isActive = projectType === faceType;
                const isBranding = faceType === 'branding';
                return (
                  <motion.div
                    key={faceType}
                    aria-hidden={!isActive}
                    inert={!isActive}
                    animate={{ opacity: reducedMotion ? (isActive ? 1 : 0) : 1 }}
                    transition={{ duration: reducedMotion ? 0.15 : 0 }}
                    className={`absolute inset-0 flex flex-col items-center justify-between rounded-2xl border p-3 ${
                      isBranding
                        ? 'border-coral/25 bg-coral/5'
                        : 'border-forest/20 bg-forest/5'
                    }`}
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      transform: isBranding && !reducedMotion ? 'rotateY(180deg)' : 'rotateY(0deg)',
                      pointerEvents: isActive ? 'auto' : 'none',
                    }}
                  >
                    <span className="text-xs font-mono uppercase tracking-wider text-forestDeep/70">
                      Project type
                    </span>
                    {renderProjectTypeOptions(faceType)}
                    <motion.p
                      initial={false}
                      animate={{ opacity: isActive ? 1 : 0 }}
                      transition={{ duration: reducedMotion ? 0.15 : 0.2, delay: reducedMotion || !isActive ? 0 : 0.6 }}
                      className="flex items-center gap-1.5 text-center text-xs font-medium text-forestDeep/80"
                      aria-hidden={!isActive}
                    >
                      {isBranding ? (
                        <Palette className="h-3.5 w-3.5 text-coralInk" aria-hidden="true" />
                      ) : (
                        <Globe className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
                      )}
                      <span>
                        You&apos;re now working on a {isBranding ? 'Logo and branding' : 'Website'} project
                      </span>
                    </motion.p>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            You&apos;re now working on a {projectType === 'branding' ? 'Logo and branding' : 'Website'} project
          </p>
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
          placeholder={
            projectType === 'branding'
              ? 'Nothing pasted yet—drop in a logo or branding brief, or try one of the samples below.'
              : EMPTY_STATES[0]
          }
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
                setText(sample.text);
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
            {isAnalyzing ? (
              <span className="inline-flex items-center gap-2 font-mono text-forest">
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>{LOADING_LINES[loadingLineIdx]}</span>
              </span>
            ) : (
              'Every Confirmed or Unclear badge cites an exact phrase—never guessed.'
            )}
          </p>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleAnalyze}
            className="rhea-right-arrow-target inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream shadow-sm hover:bg-forestDeep transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <span>{isAnalyzing ? 'Checking receipts…' : 'Review my request'}</span>
            <RightArrowIcon />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
