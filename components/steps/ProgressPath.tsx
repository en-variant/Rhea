'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { FileCheck2, HelpCircle, ListChecks, PenLine } from 'lucide-react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import type { WorkflowStep } from '@/lib/store';

interface ProgressPathProps {
  currentStep: WorkflowStep;
  hasAnalysis: boolean;
  onSelectStep: (step: WorkflowStep) => void;
}

const STEPS: { step: WorkflowStep; label: string; Icon: typeof PenLine }[] = [
  { step: 1, label: 'Paste', Icon: PenLine },
  { step: 2, label: 'Review', Icon: ListChecks },
  { step: 3, label: 'Decide', Icon: HelpCircle },
  { step: 4, label: 'Brief', Icon: FileCheck2 },
];

export function ProgressPath({
  currentStep,
  hasAnalysis,
  onSelectStep,
}: ProgressPathProps) {
  const prefersReduced = useReducedMotion();
  const connectorRefs = useRef<Array<SVGPathElement | null>>([]);
  const activeInkRef = useRef<SVGPathElement | null>(null);
  const activePillRef = useRef<HTMLButtonElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const highlightRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const reducedMotion = prefersReduced ?? false;
    gsap.registerPlugin(Flip);
    const timeline = gsap.timeline();

    connectorRefs.current.forEach((path, index) => {
      if (!path) return;
      const completed = index < currentStep - 1 && hasAnalysis;
      gsap.set(path, { strokeDashoffset: completed && reducedMotion ? 0 : 1 });
      if (completed && !reducedMotion) {
        timeline.to(path, {
          strokeDashoffset: 0,
          duration: 0.3,
          ease: 'power2.out',
        }, index * 0.12);
      }
    });

    const activeInk = activeInkRef.current;
    if (activeInk) {
      gsap.set(activeInk, { strokeDashoffset: reducedMotion ? 0 : 1 });
      if (!reducedMotion) {
        timeline.to(activeInk, {
          strokeDashoffset: 0,
          duration: 0.42,
          ease: 'power2.out',
        }, 0.12);
      }
      if (activePillRef.current && !reducedMotion) {
        gsap.fromTo(
          activePillRef.current,
          { scale: 0.92, y: 3 },
          { scale: 1, y: 0, duration: 0.5, ease: 'back.out(1.7)', overwrite: 'auto' },
        );
      }
    }
    if (navRef.current && highlightRef.current && activePillRef.current && !reducedMotion) {
      const navBounds = navRef.current.getBoundingClientRect();
      const pillBounds = activePillRef.current.getBoundingClientRect();
      const highlightState = Flip.getState(highlightRef.current);
      gsap.set(highlightRef.current, {
        x: pillBounds.left - navBounds.left,
        width: pillBounds.width,
      });
      Flip.from(highlightState, {
        duration: 0.6,
        ease: 'power3.inOut',
      });
    }

    return () => {
      timeline.kill();
    };
  }, [currentStep, hasAnalysis, prefersReduced]);

  return (
    <nav ref={navRef} aria-label="Workflow steps" className="relative flex flex-wrap items-center justify-center gap-1 sm:gap-2">
      {!prefersReduced && (
        <span
          ref={highlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[calc(100%-0.25rem)] rounded-full border border-gold/55 bg-gold/10"
          style={{ width: 0 }}
        />
      )}
      {STEPS.map(({ step, label, Icon }, idx) => {
        const isCurrent = step === currentStep;
        const canNavigate = step === 1 || hasAnalysis;

        return (
          <div key={step} className="flex items-center gap-1 sm:gap-2">
            <button
              ref={(button) => {
                if (isCurrent) activePillRef.current = button;
              }}
              type="button"
              disabled={!canNavigate}
              onClick={() => canNavigate && onSelectStep(step)}
              aria-current={isCurrent ? 'step' : undefined}
              data-focus-style="text"
              className={`relative inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-medium transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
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
              {isCurrent && (
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0.5 left-2 right-2 h-1 w-[calc(100%-1rem)]"
                  viewBox="0 0 100 6"
                  preserveAspectRatio="none"
                >
                  <path
                    ref={activeInkRef}
                    d="M2 4 C24 1, 39 5, 58 3 S82 2, 98 4"
                    fill="none"
                    stroke="#e9b957"
                    strokeLinecap="round"
                    strokeWidth="2"
                    pathLength="1"
                    strokeDasharray="1"
                    strokeDashoffset="1"
                  />
                </svg>
              )}
            </button>
            {idx < STEPS.length - 1 && (
              <svg
                aria-hidden="true"
                className="h-[2px] w-1.5 sm:w-5 shrink-0"
                viewBox="0 0 100 2"
                preserveAspectRatio="none"
              >
                <path
                  ref={(path) => { connectorRefs.current[idx] = path; }}
                  d="M1 1 H99"
                  fill="none"
                  stroke={idx < currentStep - 1 && hasAnalysis ? '#14392c' : '#14392c'}
                  strokeOpacity={idx < currentStep - 1 && hasAnalysis ? '0.65' : '0.2'}
                  strokeWidth="2"
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                />
              </svg>
            )}
          </div>
        );
      })}
    </nav>
  );
}
