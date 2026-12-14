'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Globe, Palette } from 'lucide-react';
import { BackgroundMedia } from '@/components/background/BackgroundMedia';
import { SplitText } from '@/components/anim/SplitText';
import { HandUnderline } from '@/components/HandUnderline';
import '@/components/HoldToSubmit.css';
import PaperSwap, { type PaperSwapHandle } from '@/components/PaperSwap';
import { EMPTY_STATES, STEP_INTROS, pickCopy } from '@/lib/copy';
import RM from '@/lib/rhea-motion';
import type { ProjectType } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { SemanticIcon } from '@/components/anim/SemanticActionButton';

const PROJECT_TYPE_ITEMS = [
  { value: 'website', label: 'Website', icon: <Globe className="h-3.5 w-3.5" aria-hidden="true" /> },
  { value: 'branding', label: 'Logo and branding', icon: <Palette className="h-3.5 w-3.5" aria-hidden="true" /> },
] as const;

const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const;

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

  const [optimisticSelection, setOptimisticSelection] = useState<{
    base: ProjectType;
    value: ProjectType;
  } | null>(null);
  const selectedProjectTypeRef = useRef(projectType);
  const projectTypeButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const requestRef = useRef<HTMLTextAreaElement>(null);
  const swapRef = useRef<PaperSwapHandle | null>(null);
  const analyzeTimerRef = useRef<number | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const selectedProjectType =
    optimisticSelection?.base === projectType ? optimisticSelection.value : projectType;

  useEffect(() => {
    selectedProjectTypeRef.current = projectType;
  }, [projectType]);

  useEffect(() => () => {
    if (analyzeTimerRef.current !== null) window.clearTimeout(analyzeTimerRef.current);
  }, []);

  function handleAnalyze() {
    const latest = useRheaStore.getState();
    const currentText = requestRef.current?.value ?? latest.text;
    if (currentText !== latest.text) setText(currentText);
    if (!currentText.trim() || currentText.length > 8000 || isAnalyzing) return;

    if (prefersReduced) {
      runAnalysis(true);
      return;
    }

    setIsAnalyzing(true);
    if (analyzeTimerRef.current !== null) window.clearTimeout(analyzeTimerRef.current);
    analyzeTimerRef.current = window.setTimeout(() => {
      analyzeTimerRef.current = null;
      runAnalysis(true);
      setIsAnalyzing(false);
    }, 420);
  }

  async function changeProjectType(nextType: ProjectType) {
    if (nextType === selectedProjectType) return;
    selectedProjectTypeRef.current = nextType;
    setOptimisticSelection({ base: projectType, value: nextType });

    const el = requestRef.current;
    const hasText = Boolean(el?.value?.length || useRheaStore.getState().text.length);
    if (el && hasText) {
      await RM.backspaceOut(el, { durationMs: 240 });
    }

    void swapRef.current?.swap(() => {
      if (selectedProjectTypeRef.current === nextType) {
        setText('');
        setProjectType(nextType);
        setOptimisticSelection(null);
      }
    });
  }

  function handleProjectTypeKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentType: ProjectType) {
    const currentIndex = PROJECT_TYPE_ITEMS.findIndex((item) => item.value === currentType);
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = Math.min(PROJECT_TYPE_ITEMS.length - 1, currentIndex + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = Math.max(0, currentIndex - 1);
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = PROJECT_TYPE_ITEMS.length - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    const nextType = PROJECT_TYPE_ITEMS[nextIndex].value;
    changeProjectType(nextType);
    projectTypeButtonRefs.current[nextIndex]?.focus();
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
            <SplitText text="Receipts for" />{' '}
            <HandUnderline>every</HandUnderline>{' '}
            <SplitText text="requirement." />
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
            role="group"
            aria-label="Project type"
            data-project-type-toggle=""
            data-project-type={selectedProjectType}
            className="inline-flex max-w-full items-center rounded-2xl border border-[#14352A]/15 bg-[#EFE6D0]/70 p-1"
          >
            {PROJECT_TYPE_ITEMS.map((option, index) => {
              const isActive = selectedProjectType === option.value;
              return (
                <button
                  key={option.value}
                  ref={(element) => {
                    projectTypeButtonRefs.current[index] = element;
                  }}
                  type="button"
                  aria-pressed={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => changeProjectType(option.value)}
                  onKeyDown={(event) => handleProjectTypeKeyDown(event, option.value)}
                  className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A] ${
                    isActive ? 'text-[#F7F1E3]' : 'text-[#14352A] hover:text-[#1F4D3A]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="projectTypeActivePill"
                      data-project-type-active-pill=""
                      aria-hidden="true"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { duration: 0.48, ease: SMOOTH_EASE }
                      }
                      className="pointer-events-none absolute inset-0 rounded-xl bg-[#1F4D3A] shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {option.icon}
                    <span>{option.label}</span>
                  </span>
                </button>
              );
            })}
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
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={projectType}
              initial={prefersReduced ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -5 }}
              transition={{
                duration: prefersReduced ? 0 : 0.3,
                ease: SMOOTH_EASE,
              }}
              className="mt-4 flex flex-wrap items-center gap-2"
            >
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-forestDeep/70">
                <SemanticIcon kind="try" hovered={false} active pulseSeq={0} reduced={Boolean(prefersReduced)} />
                <span>Try a sample:</span>
              </span>
              {SAMPLES[projectType].map((sample) => (
                <motion.button
                  key={sample.id}
                  type="button"
                  whileHover={prefersReduced ? undefined : { y: -2, scale: 1.03 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  onClick={() => {
                    if (requestRef.current) {
                      void RM.typeInto(requestRef.current, sample.text, { cps: 110 });
                    }
                  }}
                  className="cursor-pointer rounded-full border border-forest/20 bg-cream px-3 py-1 text-xs font-medium text-forestDeep transition-colors hover:border-forest hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-forest"
                >
                  {sample.label}
                </motion.button>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Footer CTA */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-forest/15 pt-5">
            <p className="text-xs text-forestDeep/70">
              Every Confirmed or Unclear badge cites an exact phrase—never guessed.
            </p>

            <div className="flex flex-col items-center gap-1 sm:items-end">
              <button
                type="button"
                className="hold-submit hold-submit--review"
                disabled={isAnalyzing || text.trim().length === 0 || text.length > 8000}
                aria-disabled={isAnalyzing || text.trim().length === 0 || text.length > 8000 || undefined}
                aria-busy={isAnalyzing || undefined}
                data-phase={isAnalyzing ? 'busy' : 'idle'}
                onClick={handleAnalyze}
              >
                <span className="hold-submit__label">
                  {isAnalyzing ? (
                    <><span className="hold-submit__spinner" aria-hidden="true" />Checking what you actually said…</>
                  ) : (
                    <>Review my request <ArrowRight className="w-4 h-4" aria-hidden="true" /></>
                  )}
                </span>
              </button>
            </div>
          </div>
        </PaperSwap>
      </div>
    </motion.section>
  );
}
