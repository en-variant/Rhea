'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Check, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import type { Question } from '@/lib/schemas';
import type { AiQuestionSource, AiQuestionStatus } from '@/lib/store';
import { AiConsentCard } from '@/components/AiConsentCard';

type Props = {
  consent: 'unset' | 'accepted';
  status: AiQuestionStatus;
  questions: Question[];
  source: AiQuestionSource | null;
  message: string | null;
  canRegenerate: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onRegenerate: () => void;
};

const LOADING_MESSAGES = [
  'Hiding emails and phone numbers...',
  'Reading between the lines...',
  'Drafting plain-language business questions...',
  'Checking what still needs clarity...',
];
const LOADING_STEPS = ['Redacted', 'Reviewing gaps', 'Writing questions'];

export function AiQuestionsPanel({
  consent,
  status,
  questions,
  source,
  message,
  canRegenerate,
  onAccept,
  onDecline,
  onRegenerate,
}: Props) {
  const reduceMotion = useReducedMotion() ?? false;
  const showLoading = status === 'idle' || status === 'loading';

  return (
    <section
      aria-label="Extra AI questions"
      className={
        consent === 'unset'
          ? 'mb-6'
          : 'mb-6 rounded-2xl border border-forest/20 bg-creamSoft/90 p-4 text-forestDeep sm:p-5'
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {consent === 'unset' ? (
          <motion.div
            key="consent"
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
          >
            <AiConsentCard
              onAskAi={onAccept}
              onDecline={onDecline}
            />
          </motion.div>
        ) : showLoading ? (
          <LoadingCard key="loading" reduceMotion={reduceMotion} />
        ) : status === 'ready' && questions.length > 0 ? (
          <motion.div
            key="ready"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <p role="status" className="inline-flex items-center gap-2 text-sm">
                <Check className="h-4 w-4 text-forest" aria-hidden="true" />
                {questions.length} extra question{questions.length === 1 ? '' : 's'} ready
              </p>
              {source === 'fallback' && (
                <p className="mt-1 text-xs text-forestDeep/75">
                  Offline suggestions based on missing or unclear details; no AI service was contacted.
                </p>
              )}
            </div>
            {canRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-forest/25 px-3 py-1.5 text-xs font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Regenerate once
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="error"
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="flex flex-wrap items-center justify-between gap-3"
          >
            <p role="alert" className="inline-flex items-center gap-2 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
              {message ?? 'AI questions could not be prepared. Please try again.'}
            </p>
            {canRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-forest/25 px-3 py-1.5 text-xs font-medium text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function LoadingCard({ reduceMotion }: { reduceMotion: boolean }) {
  const [messageIndex, setMessageIndex] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const messageTimer = setInterval(() => {
      setMessageIndex((index) => (index + 1) % LOADING_MESSAGES.length);
    }, 1400);
    const reviewTimer = setTimeout(() => setActiveStep(1), 450);
    const writingTimer = setTimeout(() => setActiveStep(2), 1100);
    return () => {
      clearInterval(messageTimer);
      clearTimeout(reviewTimer);
      clearTimeout(writingTimer);
    };
  }, [reduceMotion]);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
      transition={{ duration: reduceMotion ? 0 : 0.3 }}
      className="overflow-hidden rounded-2xl border border-forest/25 bg-[#FBF8F1] p-5 text-[#14352A] shadow-sm"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest/10 text-forest">
            <Sparkles className={`h-4 w-4 ${reduceMotion ? '' : 'animate-pulse'}`} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-base font-semibold">Preparing tailored business questions</h2>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={messageIndex}
                initial={reduceMotion ? false : { opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -3 }}
                transition={{ duration: reduceMotion ? 0 : 0.2 }}
                className="font-mono text-xs text-forest"
              >
                {LOADING_MESSAGES[messageIndex]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-forest/10 px-2.5 py-1 font-mono text-[11px] text-forest">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Privacy protected
        </span>
      </div>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE6D0]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#1F4D3A] via-[#D9A441] to-[#FF6F59]"
          initial={reduceMotion ? false : { width: '12%' }}
          animate={{ width: activeStep === 0 ? '32%' : activeStep === 1 ? '68%' : '92%' }}
          transition={{ duration: reduceMotion ? 0 : 0.6, ease: 'easeOut' }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {LOADING_STEPS.map((label, index) => {
          const done = index < activeStep;
          const current = index === activeStep;
          return (
            <span
              key={label}
              aria-current={current ? 'step' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                done
                  ? 'border-forest/30 bg-forest/10 text-forest'
                  : current
                    ? 'border-gold bg-gold/20 text-forestDeep'
                    : 'border-forest/10 bg-[#EFE6D0]/50 text-forestDeep/55'
              }`}
            >
              {done && <Check className="h-3 w-3" aria-hidden="true" />}
              {index + 1}. {label}
            </span>
          );
        })}
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {[0, 1, 2].map((card) => (
          <div key={card} className="rounded-xl border border-forest/10 bg-[#EFE6D0]/55 p-3">
            <div className={`h-3 w-3/4 rounded bg-forest/10 ${reduceMotion ? '' : 'animate-pulse'}`} />
            <div className={`mt-2 h-2.5 w-1/2 rounded bg-forest/10 ${reduceMotion ? '' : 'animate-pulse'}`} />
          </div>
        ))}
      </div>
    </motion.div>
  );
}
