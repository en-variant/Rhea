'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Globe, Loader2, Palette, Sparkles } from 'lucide-react';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { CustomWiggle } from 'gsap/CustomWiggle';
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

const PROJECT_MODE_COPY: Record<ProjectType, {
  heading: string;
  helper: string;
  placeholder: string;
}> = {
  website: {
    heading: 'Website project mode',
    helper: 'Capture the pages, features, and details the website needs.',
    placeholder: EMPTY_STATES[0],
  },
  branding: {
    heading: 'Logo and branding mode',
    helper: 'Capture the logo, visual identity, and final brand assets.',
    placeholder: 'Nothing pasted yet—drop in a logo or branding brief, or try one of the samples below.',
  },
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
  const [displayedProjectType, setDisplayedProjectType] = useState(projectType);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const stepRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const pastePanelRef = useRef<HTMLDivElement>(null);
  const pasteRulesRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gsapContextRef = useRef<gsap.Context | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const optionIconRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sampleChipRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const indicatorInitializedRef = useRef(false);
  const projectTypeRef = useRef(projectType);
  const [initialRotation] = useState(projectType === 'branding' ? 180 : 0);
  const targetRotation = useRef(initialRotation);

  const canSubmit = text.trim().length > 0 && text.length <= 8000 && !isAnalyzing;
  const reducedMotion = prefersReduced ?? false;

  useEffect(() => {
    if (!isAnalyzing || reducedMotion) return;
    const panel = stepRef.current;
    const shimmer = panel?.querySelector<HTMLElement>('[data-paste-loading-shimmer]');
    if (!shimmer) return;
    gsap.set(shimmer, { xPercent: -180 });
    const tween = gsap.to(shimmer, {
      xPercent: 400,
      duration: 0.75,
      repeat: 1,
      ease: 'power1.inOut',
    });
    return () => {
      tween.kill();
    };
  }, [isAnalyzing, reducedMotion]);

  useEffect(() => {
    if (!isAnalyzing) return;
    const interval = window.setInterval(() => {
      setLoadingLineIdx((prev) => (prev + 1) % LOADING_LINES.length);
    }, 900);
    return () => window.clearInterval(interval);
  }, [isAnalyzing]);

  useEffect(() => {
    if (!isAnalyzing || reducedMotion) return;
    const status = stepRef.current?.querySelector<HTMLElement>('[data-paste-loading-status]');
    if (!status) return;
    const tween = gsap.fromTo(
      status,
      { y: 8, opacity: 0, clipPath: 'inset(100% 0 0 0)' },
      { y: 0, opacity: 1, clipPath: 'inset(0 0 0 0)', duration: 0.35, ease: 'power2.out' },
    );
    return () => {
      tween.kill();
    };
  }, [loadingLineIdx, isAnalyzing, reducedMotion]);

  useLayoutEffect(() => {
    const section = stepRef.current;
    if (!section || reducedMotion) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        section.querySelectorAll<HTMLElement>('[data-paste-reveal]'),
        { opacity: 0, clipPath: 'inset(0 0 100% 0)' },
        { opacity: 1, clipPath: 'inset(0 0 0 0)', duration: 0.65, stagger: 0.08, ease: 'expo.out' },
      );
    }, section);

    return () => context.revert();
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const indicator = indicatorRef.current;
    const activeIndex = projectType === 'website' ? 0 : 1;
    const activeOption = optionRefs.current[activeIndex];
    if (!indicator || !activeOption) return;

    const initialize = !indicatorInitializedRef.current || reducedMotion;
    const target = { x: activeOption.offsetLeft, width: activeOption.offsetWidth };
    if (initialize) {
      gsap.set(indicator, target);
    } else {
      gsap.to(indicator, {
        ...target,
        duration: 0.28,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }

    optionRefs.current.forEach((option, index) => {
      const icon = optionIconRefs.current[index];
      if (!option || !icon) return;
      const selected = index === activeIndex;
      const color = selected ? '#F7F1E3' : 'rgba(20, 53, 42, 0.75)';
      const backgroundColor = !selected && option.dataset.interactiveHover === 'true'
        ? 'rgba(255, 111, 89, 0.15)'
        : 'transparent';
      if (initialize) {
        gsap.set(option, { color, backgroundColor });
        gsap.set(icon, { scale: selected ? 1 : 0.9 });
      } else {
        gsap.to(option, {
          color,
          backgroundColor,
          duration: 0.2,
          ease: 'power1.out',
          overwrite: 'auto',
        });
        gsap.to(icon, {
          scale: selected ? 1 : 0.9,
          duration: selected ? 0.2 : 0.15,
          ease: selected ? 'back.out(1.7)' : 'power1.out',
          overwrite: 'auto',
        });
      }
    });
    indicatorInitializedRef.current = true;
  }, [projectType, reducedMotion]);

  useEffect(() => {
    const toggle = toggleRef.current;
    if (!toggle) return;
    const positionIndicator = () => {
      const activeIndex = projectTypeRef.current === 'website' ? 0 : 1;
      const activeOption = optionRefs.current[activeIndex];
      const indicator = indicatorRef.current;
      if (!activeOption || !indicator) return;
      gsap.set(indicator, {
        x: activeOption.offsetLeft,
        width: activeOption.offsetWidth,
      });
    };
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(positionIndicator);
    observer?.observe(toggle);
    window.addEventListener('resize', positionIndicator);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', positionIndicator);
    };
  }, []);

  useLayoutEffect(() => {
    const panel = pastePanelRef.current;
    if (!panel || reducedMotion) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        panel.querySelectorAll<HTMLElement>('[data-paste-panel-reveal]'),
        { clipPath: 'inset(100% 0 0 0)', opacity: 0 },
        {
          clipPath: 'inset(0 0 0 0)',
          opacity: 1,
          duration: 0.75,
          stagger: 0.06,
          ease: 'expo.out',
        },
      );
    }, panel);

    return () => context.revert();
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const rules = pasteRulesRef.current;
    if (!rules) return;
    if (reducedMotion) {
      gsap.set(rules, { opacity: 0.52 });
      return;
    }

    const context = gsap.context(() => {
      gsap.fromTo(
        rules,
        { opacity: 0 },
        { opacity: 0.52, duration: 0.65, ease: 'power1.out' },
      );
    }, rules);
    return () => context.revert();
  }, [reducedMotion]);

  useEffect(() => {
    const chips = sampleChipRefs.current.filter(
      (chip): chip is HTMLButtonElement => chip !== null,
    );
    if (reducedMotion || chips.length === 0) return;

    gsap.registerPlugin(CustomEase, CustomWiggle);
    CustomWiggle.create('rheaChipScatter', { wiggles: 3, type: 'easeOut' });
    const timeline = gsap.timeline();
    timeline
      .fromTo(
        chips,
        {
          opacity: 0,
          x: () => gsap.utils.random(-24, 24),
          y: () => gsap.utils.random(14, 30),
          rotation: () => gsap.utils.random(-8, 8),
          scale: 0.78,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform',
        },
      )
      .to(
        chips,
        {
          rotation: 3,
          duration: 0.5,
          stagger: 0.08,
          ease: 'rheaChipScatter',
        },
        0.82,
      );

    return () => {
      timeline.kill();
      gsap.set(chips, { clearProps: 'transform,opacity' });
    };
  }, [displayedProjectType, reducedMotion]);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;

    const context = gsap.context(() => undefined, card);
    gsapContextRef.current = context;
    return () => {
      timelineRef.current?.kill();
      context.revert();
      gsapContextRef.current = null;
    };
  }, []);

  function handleProjectTypeChange(nextType: ProjectType) {
    if (nextType === projectTypeRef.current) return;

    projectTypeRef.current = nextType;
    setProjectType(nextType);

    const card = cardRef.current;
    const context = gsapContextRef.current;
    if (!card || !context) {
      setDisplayedProjectType(nextType);
      setLiveAnnouncement(`Switched to ${PROJECT_MODE_COPY[nextType].heading}`);
      return;
    }

    timelineRef.current?.kill();
    const nextRotation = targetRotation.current + 180;
    targetRotation.current = nextRotation;

    context.add(() => {
      const timeline = gsap.timeline();
      timelineRef.current = timeline;

      if (reducedMotion) {
        timeline
          .to(card, { opacity: 0, duration: 0.075, ease: 'power1.out' })
          .set(card, {
            rotationY: nextRotation,
            scale: 1,
            boxShadow: '0 1px 3px rgba(20, 53, 42, 0.08)',
          })
          .call(() => {
            setDisplayedProjectType(nextType);
            setLiveAnnouncement(`Switched to ${PROJECT_MODE_COPY[nextType].heading}`);
          })
          .to(card, { opacity: 1, duration: 0.075, ease: 'power1.in' });
        return;
      }

      timeline
        .to(card.querySelectorAll<HTMLElement>('[data-paste-mode-face][aria-hidden="false"]'), {
          clipPath: 'inset(0 0 100% 0)',
          y: -18,
          opacity: 0,
          duration: 0.32,
          ease: 'power2.in',
        }, 0)
        .call(() => {
          setDisplayedProjectType(nextType);
          setLiveAnnouncement(`Switched to ${PROJECT_MODE_COPY[nextType].heading}`);
        }, [], 0.32)
        .fromTo(card.querySelectorAll<HTMLElement>(`[data-paste-mode-face][data-face="${nextType}"]`), {
          clipPath: 'inset(100% 0 0 0)',
          y: 18,
          opacity: 0,
        }, {
          clipPath: 'inset(0 0 0 0)',
          y: 0,
          opacity: 1,
          duration: 0.5,
          ease: 'expo.out',
        }, 0.34);
    });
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

  function handleSampleClick(sampleText: string, event: ReactMouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    if (!reducedMotion) {
      const ripple = document.createElement('span');
      ripple.setAttribute('aria-hidden', 'true');
      ripple.className = 'pointer-events-none absolute inset-0 rounded-full bg-coral/25';
      button.style.position = 'relative';
      button.style.overflow = 'hidden';
      const bounds = button.getBoundingClientRect();
      ripple.style.left = `${event.clientX - bounds.left - bounds.height / 2}px`;
      ripple.style.top = `${event.clientY - bounds.top - bounds.height / 2}px`;
      ripple.style.width = `${bounds.height}px`;
      ripple.style.height = `${bounds.height}px`;
      button.appendChild(ripple);
      gsap.fromTo(
        ripple,
        { scale: 0, opacity: 0.75 },
        {
          scale: 1.8,
          opacity: 0,
          duration: 0.55,
          ease: 'power2.out',
          onComplete: () => ripple.remove(),
        },
      );
    }

    if (reducedMotion) {
      setText(sampleText);
      textareaRef.current?.focus();
      return;
    }

    const cursor = { i: 0 };
    gsap.to(cursor, {
      i: sampleText.length,
      duration: Math.min(1.2, sampleText.length / 24),
      ease: 'none',
      onUpdate: () => setText(sampleText.slice(0, Math.round(cursor.i))),
      onComplete: () => textareaRef.current?.focus(),
    });
  }

  return (
    <section
      ref={stepRef}
      data-anim="paste-step"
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

      <div
        ref={pastePanelRef}
        data-anim="paste-panel"
        className="paper-card rounded-3xl border border-forest/15 p-5 sm:p-8"
        data-paste-panel
      >
        {/* Project Type Toggle */}
        <div className="mb-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono uppercase tracking-wider text-forestDeep/70">
              Project type
            </span>
            <div
              ref={toggleRef}
              data-anim="paste-type-toggle"
              role="radiogroup"
              aria-label="Project type"
              className="relative inline-flex rounded-xl bg-cream p-1 border border-forest/15"
            >
              <span
                ref={indicatorRef}
                data-anim="paste-type-highlight"
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-0 top-1 z-0 rounded-lg bg-forest shadow-sm"
              />
              {([
                { type: 'website', label: 'Website', Icon: Globe },
                { type: 'branding', label: 'Logo and branding', Icon: Palette },
              ] as const).map(({ type, label, Icon }, index) => {
                const selected = projectType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-project-option
                    data-focus-style="text"
                    tabIndex={selected ? 0 : -1}
                    ref={(node) => { optionRefs.current[index] = node; }}
                    onClick={() => handleProjectTypeChange(type)}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                        event.preventDefault();
                        const nextIndex = index === 0 ? 1 : 0;
                        const nextType = nextIndex === 0 ? 'website' : 'branding';
                        handleProjectTypeChange(nextType);
                        optionRefs.current[nextIndex]?.focus();
                      }
                    }}
                    className="relative z-10 inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
                  >
                    <span
                      ref={(node) => { optionIconRefs.current[index] = node; }}
                      className="relative z-10 flex"
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative h-28 w-full" style={{ perspective: 1200 }}>
            <div
              ref={cardRef}
              data-anim="paste-mode-panel"
              className="absolute inset-0 rounded-2xl shadow-sm"
              style={{ transformStyle: 'preserve-3d' }}
            >
              {(['website', 'branding'] as const).map((faceType) => {
                const isActive = displayedProjectType === faceType;
                const Icon = faceType === 'website' ? Globe : Palette;
                return (
                  <section
                    key={faceType}
                    data-paste-mode-face
                    data-face={faceType}
                    aria-hidden={!isActive}
                    inert={!isActive}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl border border-forest/15 bg-cream p-4 text-center"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      clipPath: isActive ? 'inset(0 0 0 0)' : 'inset(100% 0 0 0)',
                      opacity: isActive ? 1 : 0,
                    }}
                  >
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-forestDeep">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {PROJECT_MODE_COPY[faceType].heading}
                    </h2>
                    <p className="text-xs text-forestDeep/75">
                      {PROJECT_MODE_COPY[faceType].helper}
                    </p>
                  </section>
                );
              })}
            </div>
          </div>
          <p className="sr-only" aria-live="polite" aria-atomic="true">{liveAnnouncement}</p>
        </div>

        {/* Request Textarea */}
        <label htmlFor="request-input" className="sr-only">
          Client project request
        </label>
        <div className="relative" data-anim="paste-textarea">
          <div
            ref={pasteRulesRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-[1px] z-0 rounded-[15px]"
            style={{
              backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent 27px, rgba(20, 53, 42, 0.12) 28px, transparent 29px)',
              maskImage: 'linear-gradient(to bottom, black 0%, black 70%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 0%, black 70%, transparent 100%)',
            }}
          />
          <textarea
            ref={textareaRef}
            id="request-input"
            rows={6}
            maxLength={8000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={PROJECT_MODE_COPY[displayedProjectType].placeholder}
            className="relative z-10 w-full rounded-2xl border border-forest/20 bg-transparent p-4 text-base text-forestDeep placeholder:text-forestDeep/45 leading-relaxed focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 resize-y"
          />
        </div>

        <p className={`mt-2 text-right font-mono text-[10px] ${text.length >= 8000 ? 'text-coralText' : 'text-forestDeep/55'}`}>
          {text.length.toLocaleString()} / 8,000 characters
        </p>

        {/* Sample Request Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-forestDeep/70 mr-1">
            <Sparkles className="w-3.5 h-3.5 text-coral" aria-hidden="true" />
            <span>Try a sample:</span>
          </span>
          {SAMPLES[displayedProjectType].map((sample, index) => (
            <button
              key={sample.id}
              ref={(element) => { sampleChipRefs.current[index] = element; }}
              type="button"
              data-anim="paste-sample-pill"
              data-focus-style="highlight"
              onClick={(event) => handleSampleClick(sample.text, event)}
              data-sample-chip
              className="rounded-full border border-forest/20 bg-cream px-3 py-1 text-xs font-medium text-forestDeep hover:border-forest hover:bg-forest/5 transition-[color,background-color,border-color,transform] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-forest/15 pt-5">
          <p className="text-xs text-forestDeep/70">
            {isAnalyzing ? (
              <span
                key={loadingLineIdx}
                data-paste-loading-status
                className="inline-flex items-center gap-2 font-mono text-forest"
              >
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
            data-anim="paste-review-button"
            data-magnetic
            data-focus-style="ink"
            className="rhea-right-arrow-target relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-forest px-5 py-3 text-sm font-medium text-cream shadow-sm hover:bg-forestDeep transition-colors disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
          >
            <span>
              {isAnalyzing
                ? (loadingLineIdx % 2 === 0
                    ? 'Checking what you actually said…'
                    : 'Checking receipts…')
                : 'Review my request'}
            </span>
            <RightArrowIcon />
            {isAnalyzing && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-cream/35"
                data-paste-loading-shimmer
              />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
