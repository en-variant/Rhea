'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight, BookOpen, UsersRound, X } from 'lucide-react';
import Link from 'next/link';
import { getLandingRevealProps } from '@/components/anim/LandingReveal';
import { AuthScreen } from '@/components/AuthScreen';
import { ChooseYourSide, type SideRole } from '@/components/ChooseYourSide';
import { RheaThreadSlider } from '@/components/RheaThreadSlider';
import type { AuthUser } from '@/lib/auth';

type Role = SideRole;

const ROLE_QUESTIONS: Record<Role, { intro: string; questions: { text: string; note: string }[] }> = {
  client: {
    intro: 'Start with what you need. Rhea helps turn your request into a clear, shared plan.',
    questions: [
      { text: 'How many pages should the website have?', note: 'Shape the size of the first build.' },
      { text: 'What links should appear in your navigation menu?', note: 'Make it easy for visitors to find their way.' },
      { text: 'How should visitors reach you through the site?', note: 'Decide what a useful contact path looks like.' },
    ],
  },
  freelancer: {
    intro: 'Before work begins, get the details that protect scope, timing, and a good handoff.',
    questions: [
      { text: 'Who is writing the text for the website pages?', note: 'Know what is included and who owns the copy.' },
      { text: 'Who will provide the logo and photos for the site?', note: 'Catch dependencies before they hold up a build.' },
      { text: 'When do you need the first version ready to review?', note: 'Set a realistic schedule for feedback and delivery.' },
    ],
  },
};

interface LandingExperienceProps {
  onSuccess: (user: AuthUser) => void;
  onDemo?: () => void;
  entering?: boolean;
  demoLoading?: boolean;
  demoError?: string | null;
  modalOpen?: boolean;
}

export function LandingExperience({
  onSuccess,
  onDemo,
  entering = false,
  demoLoading = false,
  demoError = null,
}: LandingExperienceProps) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalRole, setModalRole] = useState<Role | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const roleTriggerRef = useRef<HTMLButtonElement>(null);
  const introScrollTargetRef = useRef<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion ?? false;
  const loaderDone = true;
  const mainRef = useRef<HTMLElement>(null);
  const pageProgress = useMotionValue(0);
  const scrollProgress = useSpring(pageProgress, {
    stiffness: reducedMotion ? 1000 : 120,
    damping: reducedMotion ? 100 : 30,
    restDelta: 0.001,
  });
  useEffect(() => {
    let updateFrame = 0;
    const measureProgressRange = () => {
      const heading = document.getElementById('role-title');
      const start = heading
        ? heading.getBoundingClientRect().top + window.scrollY
        : 0;
      const end = Math.max(
        start + 1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const range = Math.max(1, end - start);
      pageProgress.set(
        Math.max(0, Math.min(1, (window.scrollY - start) / range)),
      );
    };
    const updateProgressRange = () => {
      if (updateFrame) return;
      updateFrame = window.requestAnimationFrame(() => {
        updateFrame = 0;
        measureProgressRange();
      });
    };

    measureProgressRange();
    window.addEventListener('scroll', updateProgressRange, { passive: true });
    window.addEventListener('resize', updateProgressRange, { passive: true });
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(updateProgressRange);
    if (mainRef.current) observer?.observe(mainRef.current);

    return () => {
      window.removeEventListener('scroll', updateProgressRange);
      window.removeEventListener('resize', updateProgressRange);
      if (updateFrame) window.cancelAnimationFrame(updateFrame);
      observer?.disconnect();
    };
  }, [pageProgress]);

  useEffect(() => {
    const scrollToIntroTarget = (target: string | null | undefined) => {
      if (!target || introScrollTargetRef.current === target) return;
      const element = document.getElementById(target);
      if (!element) return;
      introScrollTargetRef.current = target;
      element.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    };
    const onIntroComplete = (event: Event) => {
      const customEvent = event as CustomEvent<{ target?: string | null }>;
      scrollToIntroTarget(customEvent.detail?.target);
    };

    window.addEventListener('rhea:intro-complete', onIntroComplete);
    return () => window.removeEventListener('rhea:intro-complete', onIntroComplete);
  }, [reducedMotion]);

  useLayoutEffect(() => {
    const element = dialogRef.current;
    if (!element) return;

    if (modalOpen) {
      if (!element.open) element.showModal();
      return;
    }

    if (element.open) element.close();
    if (roleTriggerRef.current?.isConnected) {
      roleTriggerRef.current.focus({ preventScroll: true });
    }
    roleTriggerRef.current = null;

    return () => {
      if (element.open) element.close();
    };
  }, [modalOpen]);

  function chooseRole(role: Role, trigger: HTMLButtonElement) {
    setSelectedRole(role);
    roleTriggerRef.current = trigger;
    setModalRole(role);
    setModalOpen(true);
  }

  function closeDialog() {
    setModalOpen(false);
    setModalRole(null);
  }

  function openSignIn(trigger: HTMLButtonElement) {
    const role = selectedRole ?? 'client';
    setSelectedRole(role);
    roleTriggerRef.current = trigger;
    setModalRole(role);
    setModalOpen(true);
  }

  const roleContent = selectedRole ? ROLE_QUESTIONS[selectedRole] : null;
  return (
    <main
      ref={mainRef}
      className="relative isolate overflow-x-clip"
    >
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-coral"
          style={{ scaleX: scrollProgress }}
        />
      )}
      <header className="sticky top-0 z-30 border-b border-forest/15 bg-cream/95">
        <div className="site-container flex items-center justify-between gap-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
            aria-label="Rhea Notebook home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-cream">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">Rhea Notebook</span>
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-3 text-xs font-medium sm:gap-6 sm:text-sm">
            <a href="#how-it-works" className="hidden rounded-md text-forestDeep/80 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest sm:inline">How it works</a>
            <a href="#choose-role" className="rounded-full bg-forest px-4 py-2 text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Get started</a>
          </nav>
        </div>
      </header>

      <ChooseYourSide
        roleContent={ROLE_QUESTIONS}
        selectedRole={selectedRole}
        onChooseRole={chooseRole}
        onOpenSignIn={openSignIn}
        modalOpen={modalOpen}
        onDemo={onDemo ?? (() => undefined)}
        entering={entering}
        demoLoading={demoLoading}
        demoError={demoError}
      />

      <RheaThreadSlider />

      <section id="thread-end" aria-label="People make every decision" className="landing-section relative z-10 border-y border-forest/10 bg-creamSoft/55">
        <div className="site-container">
          <motion.div {...getLandingRevealProps('up', reducedMotion, loaderDone)} className="rounded-2xl border border-forest/15 bg-forest px-6 py-7 text-cream sm:px-8">
            <div className="relative grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="font-hand text-2xl text-coral">People make every decision.</p>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cream/80">Rhea keeps the client’s words at the center, then helps both sides make the open decisions together.</p>
              </div>
              <a data-thread-end href="#choose-role" className="inline-flex w-fit items-center gap-2 rounded-xl bg-cream px-4 py-2.5 text-sm font-semibold text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream">See your path <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="questions" aria-labelledby="questions-title" className="landing-section relative z-10 scroll-mt-20 border-t border-forest/10 bg-creamSoft/55">
        <div className="site-container grid gap-6 lg:grid-cols-2 lg:items-start">
          <div className="lg:sticky lg:top-28">
            <motion.p {...getLandingRevealProps('up', reducedMotion, loaderDone)} className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">A few good questions</motion.p>
            <motion.h2 {...getLandingRevealProps('up', reducedMotion, loaderDone, { delay: 0.15 })} id="questions-title" className="mt-3 font-display text-3xl font-semibold text-forestDeep sm:text-4xl">The right details make room for good work.</motion.h2>
            {roleContent ? (
              <motion.p {...getLandingRevealProps('up', reducedMotion, loaderDone, { delay: 0.3 })} className="mt-4 text-sm leading-relaxed text-forestDeep/75">{roleContent.intro}</motion.p>
            ) : (
              <motion.p {...getLandingRevealProps('up', reducedMotion, loaderDone, { delay: 0.3 })} className="mt-4 text-sm leading-relaxed text-forestDeep/75">Choose Client or Freelancer above to reveal the questions that help your side of the project.</motion.p>
            )}
            {roleContent && <motion.span {...getLandingRevealProps('up', reducedMotion, loaderDone, { delay: 0.45 })} className="mt-5 inline-flex rounded-full border border-forest/15 bg-cream px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-forestDeep/75">{selectedRole === 'client' ? 'Client perspective' : 'Freelancer perspective'}</motion.span>}
          </div>

          <div aria-live="polite" className={roleContent ? 'grid grid-rows-[repeat(3,minmax(0,1fr))] gap-6' : ''}>
            {roleContent ? roleContent.questions.map((question, index) => (
              <motion.article
                {...getLandingRevealProps('up', reducedMotion, loaderDone, { delay: index * 0.15 })}
                key={`${selectedRole}-${question.text}`}
                data-interactive-card="question"
                data-interactive-tilt=""
                className="flex h-full gap-4 rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm sm:p-6"
              >
                <div data-interactive-surface="" className="relative flex w-full gap-4">
                  <span data-interactive-decoration="" className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gold/20 font-mono text-xs font-semibold text-forestDeep">0{index + 1}</span>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-forestDeep sm:text-xl">{question.text}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-forestDeep/70">{question.note}</p>
                  </div>
                </div>
              </motion.article>
            )) : (
              <motion.div {...getLandingRevealProps('up', reducedMotion, loaderDone)} className="flex min-h-44 items-center justify-center rounded-2xl border border-dashed border-forest/25 bg-cream/70 p-6 text-center">
                <p className="max-w-sm text-sm leading-relaxed text-forestDeep/65">Your role-tailored questions will appear here after you choose a path.</p>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      <footer id="brand" className="landing-section relative z-10 overflow-hidden border-t border-forest/10 text-center">
        <motion.div
          {...getLandingRevealProps('up', reducedMotion, loaderDone)}
          className="site-container flex flex-col items-center"
        >
          <span className="relative flex h-16 w-16 items-center justify-center rounded-[1.35rem] bg-forest text-cream shadow-[0_12px_30px_-12px_rgba(20,53,42,0.7)]">
            <BookOpen className="h-7 w-7" aria-hidden="true" />
            <motion.span
              aria-hidden="true"
              className="absolute -inset-1 rounded-[1.55rem] border border-forest/35"
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.12], opacity: [0.65, 0] }}
              transition={prefersReducedMotion ? undefined : { duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
            />
          </span>
          <p className="mt-5 font-display text-2xl font-semibold tracking-tight text-forestDeep">Rhea Notebook</p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-forestDeep/55">Receipts for every requirement</p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-forestDeep/70">A clear project story, with every detail connected to the words that started it.</p>
        </motion.div>
      </footer>

      <dialog
        ref={dialogRef}
        aria-labelledby={
          modalRole === 'client'
            ? 'client-dialog-title'
            : modalRole === 'freelancer'
              ? 'freelancer-dialog-title'
              : undefined
        }
        className="landing-dialog m-auto max-h-[92dvh] w-[calc(100%-1rem)] max-w-5xl overflow-hidden rounded-3xl border-0 bg-transparent p-0 text-forestDeep"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            closeDialog();
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        {modalOpen && modalRole === 'client' && (
          <div className="landing-dialog__window relative flex max-h-[92dvh] flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl">
            <h2 id="client-dialog-title" className="sr-only">Client sign in</h2>
            <div className="landing-dialog__chrome z-20 flex shrink-0 items-center justify-between gap-4 border-b border-forest/15 bg-cream/95 px-5 py-3 backdrop-blur-md">
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true" className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gold" />
                  <span className="h-2.5 w-2.5 rounded-full bg-forest" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/70">Rhea / Client workspace</span>
              </span>
              <button type="button" autoFocus aria-label="Close client sign in" onClick={closeDialog} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <AuthScreen
                onSuccess={(user) => {
                  closeDialog();
                  onSuccess(user);
                }}
                entering={entering}
                embedded
                showWorkspaceSelection={false}
              />
            </div>
          </div>
        )}
        {modalOpen && modalRole === 'freelancer' && (
          <div className="landing-dialog__window relative mx-auto flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-3xl border border-forest/15 bg-creamSoft shadow-2xl">
            <div className="landing-dialog__chrome flex shrink-0 items-center justify-between gap-4 border-b border-forest/15 bg-cream/80 px-5 py-3">
              <span className="flex items-center gap-2.5">
                <span aria-hidden="true" className="flex gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                  <span className="h-2.5 w-2.5 rounded-full bg-gold" />
                  <span className="h-2.5 w-2.5 rounded-full bg-forest" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/70">Rhea / Freelancer preview</span>
              </span>
              <button type="button" autoFocus aria-label="Close freelancer notice" onClick={closeDialog} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto p-7 sm:p-10">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/20 text-coralInk"><UsersRound className="h-5 w-5" aria-hidden="true" /></span>
              <h2 id="freelancer-dialog-title" className="mt-5 font-display text-3xl font-semibold text-forestDeep">Launching Soon</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-forestDeep/75">The freelancer workspace is on its way. In the meantime, explore the client experience and see how Rhea turns project requests into clear briefs.</p>
              <button type="button" onClick={() => setModalRole('client')} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                View the Client demo <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
