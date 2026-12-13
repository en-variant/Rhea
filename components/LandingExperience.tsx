'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { Logo } from '@/components/Logo';
import { HandUnderline } from '@/components/HandUnderline';
import Link from 'next/link';
import { getLandingRevealProps } from '@/components/anim/LandingReveal';
import { AuthModal, type AuthModalHandle } from '@/components/auth/AuthModal';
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
  accountsAvailable?: boolean;
}

export function LandingExperience({
  onSuccess,
  onDemo,
  entering = false,
  demoLoading = false,
  demoError = null,
}: LandingExperienceProps) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const authModalRef = useRef<AuthModalHandle>(null);
  const [freelancerNoticeOpen, setFreelancerNoticeOpen] = useState(false);
  const freelancerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const continueToClientRef = useRef(false);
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

  useLayoutEffect(() => {
    if (freelancerNoticeOpen || !continueToClientRef.current) return;
    continueToClientRef.current = false;
    authModalRef.current?.open(freelancerTriggerRef.current);
  }, [freelancerNoticeOpen]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('freelancer') !== 'launching-soon') return;

    const frame = window.requestAnimationFrame(() => {
      setSelectedRole('freelancer');
      setFreelancerNoticeOpen(true);
      window.history.replaceState(window.history.state, '', '/choose');
    });

    return () => window.cancelAnimationFrame(frame);
  }, []);

  const cancelAnchorScrollRef = useRef<(() => void) | null>(null);
  const navigateToRoleOptions = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      const wrapper = document.getElementById('choose-role');
      if (!wrapper) return;
      cancelAnchorScrollRef.current?.();

      const scrollDistance = Math.max(
        0,
        wrapper.offsetHeight - window.innerHeight,
      );
      const start = window.scrollY;
      const destination = Math.max(
        0,
        wrapper.getBoundingClientRect().top + start + scrollDistance,
      );
      const previousScrollBehavior = document.documentElement.style.scrollBehavior;
      const revealRoleOptions = () => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            window.dispatchEvent(new Event('rhea:skip-role-reveal'));
            window.dispatchEvent(new Event('rhea:highlight-role-options'));
          });
        });
      };
      document.documentElement.style.scrollBehavior = 'auto';

      if (reducedMotion || Math.abs(destination - start) < 1) {
        window.scrollTo(0, destination);
        document.documentElement.style.scrollBehavior = previousScrollBehavior;
        revealRoleOptions();
        return;
      }

      let frame = 0;
      let startTime: number | null = null;
      let cancel: () => void = () => {};
      const finish = (highlight: boolean) => {
        if (frame) window.cancelAnimationFrame(frame);
        window.removeEventListener('wheel', cancel, true);
        window.removeEventListener('touchstart', cancel, true);
        window.removeEventListener('pointerdown', cancel, true);
        window.removeEventListener('keydown', cancel, true);
        document.documentElement.style.scrollBehavior = previousScrollBehavior;
        cancelAnchorScrollRef.current = null;
        if (highlight) {
          revealRoleOptions();
        }
      };
      cancel = () => finish(false);
      const tick = (time: number) => {
        startTime ??= time;
        const progress = Math.min(1, (time - startTime) / 1000);
        const eased = 1 - Math.pow(1 - progress, 3);
        window.scrollTo(0, start + (destination - start) * eased);
        if (progress < 1) {
          frame = window.requestAnimationFrame(tick);
        } else {
          finish(true);
        }
      };
      cancelAnchorScrollRef.current = cancel;
      window.addEventListener('wheel', cancel, true);
      window.addEventListener('touchstart', cancel, true);
      window.addEventListener('pointerdown', cancel, true);
      window.addEventListener('keydown', cancel, true);
      frame = window.requestAnimationFrame(tick);
    },
    [reducedMotion],
  );
  const navigateToHowItWorks = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      const target = document.getElementById('how-it-works');
      if (!target) return;
      cancelAnchorScrollRef.current?.();
      window.history.replaceState(window.history.state, '', '#how-it-works');
      window.dispatchEvent(new Event('rhea:skip-role-reveal'));
      document
        .getElementById('how-it-works')
        ?.dispatchEvent(new Event('rhea:rts-skip-navigation'));

      const start = window.scrollY;
      const header = document.querySelector<HTMLElement>('header[aria-label="Site header"]');
      const destination = Math.max(
        0,
        target.getBoundingClientRect().top + start - (header?.offsetHeight ?? 64),
      );
      if (reducedMotion || Math.abs(destination - start) < 1) {
        const previousScrollBehavior = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, destination);
        document.documentElement.style.scrollBehavior = previousScrollBehavior;
        return;
      }

      const previousScrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = 'auto';
      let frame = 0;
      let startTime: number | null = null;
      let cancel: () => void = () => {};
      const finish = () => {
        if (frame) window.cancelAnimationFrame(frame);
        window.removeEventListener('wheel', cancel, true);
        window.removeEventListener('touchstart', cancel, true);
        window.removeEventListener('pointerdown', cancel, true);
        window.removeEventListener('keydown', cancel, true);
        document.documentElement.style.scrollBehavior = previousScrollBehavior;
        cancelAnchorScrollRef.current = null;
      };
      cancel = () => finish();
      const tick = (time: number) => {
        startTime ??= time;
        const progress = Math.min(1, (time - startTime) / 1200);
        const eased = 1 - Math.pow(1 - progress, 3);
        window.scrollTo(0, start + (destination - start) * eased);
        if (progress < 1) {
          frame = window.requestAnimationFrame(tick);
        } else {
          finish();
        }
      };
      cancelAnchorScrollRef.current = cancel;
      window.addEventListener('wheel', cancel, true);
      window.addEventListener('touchstart', cancel, true);
      window.addEventListener('pointerdown', cancel, true);
      window.addEventListener('keydown', cancel, true);
      frame = window.requestAnimationFrame(tick);
    },
    [reducedMotion],
  );

  useEffect(
    () => () => cancelAnchorScrollRef.current?.(),
    [],
  );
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

  function chooseRole(role: Role, trigger: HTMLButtonElement) {
    if (role === 'freelancer') {
      freelancerTriggerRef.current = trigger;
      setSelectedRole('freelancer');
      setFreelancerNoticeOpen(true);
      return;
    }

    setSelectedRole('client');
    authModalRef.current?.open(trigger);
  }

  function openSignIn(trigger: HTMLButtonElement) {
    authModalRef.current?.open(trigger);
  }

  function continueToClient() {
    continueToClientRef.current = true;
    setSelectedRole('client');
    setFreelancerNoticeOpen(false);
  }

  const roleContent = selectedRole ? ROLE_QUESTIONS[selectedRole] : null;
  return (
    <>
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
      <header aria-label="Site header" className="sticky top-0 z-30 border-b border-forest/15 bg-cream/95">
        <div className="site-container flex items-center justify-between gap-4 py-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
            aria-label="Rhea Notebook — home"
          >
            <Logo variant="light" width={132} />
          </Link>
          <nav aria-label="Main navigation" className="flex items-center gap-3 text-xs font-medium sm:gap-6 sm:text-sm">
            <a href="#how-it-works" onClick={navigateToHowItWorks} className="rounded-md text-forestDeep/80 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest">How it works</a>
          </nav>
        </div>
      </header>

      <ChooseYourSide
        roleContent={ROLE_QUESTIONS}
        selectedRole={selectedRole}
        onChooseRole={chooseRole}
        onOpenSignIn={openSignIn}
        modalOpen={false}
        onDemo={onDemo ?? (() => undefined)}
        entering={entering}
        demoLoading={demoLoading}
        demoError={demoError}
      />

      {/* Spec 5 D: Editorial handwriting overview, sticky-note steps, mock receipt, and tour CTA */}
      <section
        id="how-it-works"
        aria-labelledby="editorial-overview-title"
        className="landing-section relative z-10 border-t border-forest/10 bg-cream"
      >
        <div className="site-container space-y-10">
          <div className="relative max-w-3xl space-y-3">
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="pointer-events-none absolute -left-12 top-1 hidden h-10 w-10 text-forestDeep/35 lg:block"
            >
              <path
                d="M8 34 C 14 14, 28 10, 40 20 M33 12 L41 21 L30 23"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h2
              id="editorial-overview-title"
              className="font-display text-3xl font-semibold text-forestDeep sm:text-4xl"
            >
              Turn one messy message into a <HandUnderline>confirmed</HandUnderline> plan and{' '}
              <HandUnderline>sketch</HandUnderline>.
            </h2>
            <p className="font-note text-[21px] leading-snug text-forestDeep">
              Every detail stays linked to your exact words — never guessed silently.
            </p>
          </div>

          {/* Sticky-note cards for the three steps */}
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Paste the request',
                body: 'Drop in an email, chat message, or rough note. Rhea highlights what is clear and what is missing.',
              },
              {
                num: '02',
                title: 'Answer only what is open',
                body: 'Pick plain-English options with visual previews. Nothing is assumed without your click.',
              },
              {
                num: '03',
                title: 'Sketch & hand off cleanly',
                body: 'Adjust colours, fonts, and sections in the Studio, then share a printable brief.',
              },
            ].map((step) => (
              <article
                key={step.num}
                className="rounded-2xl border border-forest/15 bg-[#FAF6ED] p-5 shadow-sm space-y-2"
              >
                <span className="block font-hand text-[26px] leading-none font-bold text-[#B8432F]">
                  {step.num}
                </span>
                <h3 className="font-display text-lg font-semibold text-forestDeep">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-forestDeep/85">
                  {step.body}
                </p>
              </article>
            ))}
          </div>

          {/* CSS mock receipt with hover/focus highlighted quote + Who is it for */}
          <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
            <div className="rounded-2xl border border-forest/20 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-dashed border-forest/20 pb-2 text-xs font-mono text-forestDeep/70">
                <span>PROOF RECEIPT</span>
                <span>CONFIRMED</span>
              </div>
              <p className="text-sm leading-relaxed text-forestDeep">
                Client wrote:{' '}
                <button
                  type="button"
                  className="rounded bg-coral/15 px-1.5 py-0.5 text-left font-medium text-forestDeep underline decoration-[#B8432F] underline-offset-4 hover:bg-coral/30 focus-visible:bg-coral/30 focus-visible:outline-2 focus-visible:outline-forest cursor-pointer"
                >
                  &ldquo;We need a menu and a contact form, no blog.&rdquo;
                </button>
              </p>
              <p className="font-note text-[20px] text-[#B8432F]">
                Menu &amp; Contact added as solid. Blog left out.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-4 space-y-1.5">
                <p className="font-hand text-[24px] leading-tight font-bold text-forestDeep">
                  For clients
                </p>
                <p className="text-xs leading-relaxed text-forestDeep/85">
                  See what you are asking for in real pages before anyone writes code.
                </p>
              </div>
              <div className="rounded-2xl border border-forest/15 bg-creamSoft/60 p-4 space-y-1.5">
                <p className="font-hand text-[24px] leading-tight font-bold text-forestDeep">
                  For freelancers
                </p>
                <p className="text-xs leading-relaxed text-forestDeep/85">
                  Receive a verified brief with receipts, open questions, and design tokens.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/15 bg-creamSoft/70 px-6 py-5">
            <p className="font-display text-lg font-semibold text-forestDeep">
              Ready to try it with a sample request?
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onDemo?.()}
                disabled={demoLoading}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                Start the 3-minute tour
              </button>
              <Link
                href="/freelancers"
                onClick={() => {
                  try {
                    localStorage.setItem(
                      'rhea-workflow-v1',
                      JSON.stringify({
                        state: {
                          text: 'I own a cozy neighbourhood cafe serving espresso, coffee, and weekend brunch. We need a menu and a contact form, no blog.',
                          projectType: 'website',
                          answers: [],
                        },
                        version: 1,
                      }),
                    );
                  } catch {
                    // Ignore storage errors
                  }
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-forest/25 bg-cream px-4 py-2.5 text-sm font-semibold text-forestDeep hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Judge tour
              </Link>
            </div>
          </div>
        </div>
      </section>

      <RheaThreadSlider />

      <section id="thread-end" aria-label="People make every decision" className="landing-section relative z-10 border-y border-forest/10 bg-creamSoft/55">
        <div className="site-container">
          <motion.div {...getLandingRevealProps('up', reducedMotion, loaderDone)} className="rounded-2xl border border-forest/15 bg-forest px-6 py-7 text-cream sm:px-8">
            <div className="relative grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <p className="font-hand text-2xl text-coral">People make every decision.</p>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cream/80">Rhea keeps the client’s words at the center, then helps both sides make the open decisions together.</p>
              </div>
              <button data-thread-end type="button" onClick={navigateToRoleOptions} className="inline-flex w-fit items-center gap-2 rounded-xl bg-cream px-4 py-2.5 text-sm font-semibold text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream">See your path</button>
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
          <span className="relative">
            <Logo variant="light" width={132} />
            <motion.span
              aria-hidden="true"
              className="absolute -inset-1 rounded-[1.55rem] border border-forest/35"
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.12], opacity: [0.65, 0] }}
              transition={prefersReducedMotion ? undefined : { duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
            />
          </span>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-forestDeep/55">Receipts for every requirement</p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-forestDeep/70">A clear project story, with every detail connected to the words that started it.</p>
        </motion.div>
      </footer>

    </main>
    <AuthModal ref={authModalRef} onSuccess={onSuccess} entering={entering} />
    {freelancerNoticeOpen && (
      <FreelancerNotice
        triggerRef={freelancerTriggerRef}
        onClose={() => setFreelancerNoticeOpen(false)}
        onContinueAsClient={continueToClient}
        reducedMotion={reducedMotion}
      />
    )}
    </>
  );
}

function FreelancerNotice({
  triggerRef,
  onClose,
  onContinueAsClient,
  reducedMotion,
}: {
  triggerRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onContinueAsClient: () => void;
  reducedMotion: boolean;
}) {
  type Phase = 'opening' | 'open' | 'closing';
  type CloseAction = 'close' | 'continue';

  const [phase, setPhase] = useState<Phase>('opening');
  const phaseRef = useRef<Phase>('opening');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(true);
  const closeActionRef = useRef<CloseAction>('close');
  const transition = reducedMotion
    ? { duration: 0 }
    : { type: 'tween' as const, duration: 0.34, ease: 'easeOut' as const };

  function beginClose(action: CloseAction) {
    if (phaseRef.current === 'closing') return;
    closeActionRef.current = action;
    phaseRef.current = 'closing';
    setPhase('closing');
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const trigger = triggerRef.current;
    if (!dialog) return;

    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus();

    return () => {
      if (dialog.open) dialog.close();
      if (restoreFocusRef.current && trigger?.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [triggerRef]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="freelancer-notice-title"
      className="landing-dialog z-50 inset-0 m-auto h-fit max-h-[92dvh] w-[calc(100%-1rem)] max-w-xl overflow-hidden rounded-3xl border-0 bg-transparent p-0 text-forestDeep"
      onCancel={(event) => {
        event.preventDefault();
        beginClose('close');
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          beginClose('close');
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) beginClose('close');
      }}
    >
      <motion.div
        initial="closed"
        animate={phase === 'closing' ? 'closed' : 'open'}
        variants={{
          open: { opacity: 1, scale: 1, y: 0, rotateX: 0 },
          closed: { opacity: 0, scale: 0.88, y: 18, rotateX: -8 },
        }}
        transition={transition}
        onAnimationComplete={(definition) => {
          if (definition === 'open' && phaseRef.current === 'opening') {
            phaseRef.current = 'open';
            setPhase('open');
          } else if (definition === 'closed' && phaseRef.current === 'closing') {
            phaseRef.current = 'open';
            if (closeActionRef.current === 'continue') {
              restoreFocusRef.current = false;
              onContinueAsClient();
            } else {
              onClose();
            }
          }
        }}
        style={{
          transformPerspective: 1200,
          transformOrigin: '50% 18%',
          willChange: 'transform, opacity',
          pointerEvents: phase === 'closing' ? 'none' : 'auto',
        }}
        className="landing-dialog__window relative flex max-h-[92dvh] flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl"
      >
        <div className="landing-dialog__chrome z-20 flex shrink-0 items-center justify-between gap-4 border-b border-forest/15 bg-cream/95 px-5 py-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/70">
            Rhea / Freelancer workspace
          </span>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close freelancer notice"
            onClick={() => beginClose('close')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="flex flex-col items-center gap-3 px-5 py-8 text-center sm:px-8">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coralInk">
            Freelancer workspace
          </p>
          <h2
            id="freelancer-notice-title"
            className="max-w-md font-display text-2xl font-semibold leading-tight text-forestDeep sm:text-3xl"
          >
            Freelancer workspace is launching soon
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-forestDeep/75">
            The freelancer experience is on its way. Continue as a client to explore the workspace.
          </p>
          <button
            type="button"
            onClick={() => beginClose('continue')}
            className="mt-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            Continue as client
          </button>
        </div>
      </motion.div>
    </dialog>
  );
}
