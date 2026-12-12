'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { Logo } from '@/components/Logo';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createPortal } from 'react-dom';
import { getLandingRevealProps } from '@/components/anim/LandingReveal';
import { AuthScreen } from '@/components/AuthScreen';
import { ChooseYourSide, type SideRole } from '@/components/ChooseYourSide';
import { RheaThreadSlider } from '@/components/RheaThreadSlider';
import type { AuthUser } from '@/lib/auth';
import RM from '@/lib/rhea-motion';

type Role = SideRole;
type DialogStatus = 'closed' | 'opening' | 'open' | 'closing';
type DialogKind = 'signIn' | 'launchingSoon';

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
  accountsAvailable = true,
}: LandingExperienceProps) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [modalStatus, setModalStatus] = useState<DialogStatus>('closed');
  const [modalRole, setModalRole] = useState<Role | null>(null);
  const [dialogKind, setDialogKind] = useState<DialogKind>('signIn');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogWindowRef = useRef<HTMLDivElement>(null);
  const dialogBackdropRef = useRef<HTMLDivElement>(null);
  const dialogMorphRef = useRef<ReturnType<typeof RM.morph> | null>(null);
  const roleTriggerRef = useRef<HTMLButtonElement>(null);
  const pendingCloseRef = useRef(false);
  const openingCompleteRef = useRef(false);
  const bodyLockRef = useRef<{
    overflow: string;
    paddingRight: string;
    scrollY: number;
  } | null>(null);
  const pathname = usePathname();
  const previousPathnameRef = useRef(pathname);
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
    const params = new URLSearchParams(window.location.search);
    if (params.get('freelancer') !== 'launching-soon') return;
    const frame = window.requestAnimationFrame(() => {
      setSelectedRole('freelancer');
      setModalRole('freelancer');
      setDialogKind('launchingSoon');
      setModalStatus('opening');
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

  useLayoutEffect(() => {
    const element = dialogRef.current;
    if (modalStatus === 'closed') {
      if (element?.open) element.close();
      const previousLock = bodyLockRef.current;
      if (previousLock) {
        document.body.style.overflow = previousLock.overflow;
        document.body.style.paddingRight = previousLock.paddingRight;
        if (window.scrollY !== previousLock.scrollY) {
          window.scrollTo(0, previousLock.scrollY);
        }
        bodyLockRef.current = null;
      }
      if (roleTriggerRef.current?.isConnected) {
        roleTriggerRef.current.focus({ preventScroll: true });
      }
      roleTriggerRef.current = null;
      return;
    }
    if (!element) return;

    if (!bodyLockRef.current) {
      bodyLockRef.current = {
        overflow: document.body.style.overflow,
        paddingRight: document.body.style.paddingRight,
        scrollY: window.scrollY,
      };
      const scrollbarWidth = Math.max(
        0,
        window.innerWidth - document.documentElement.clientWidth,
      );
      document.body.style.overflow = 'hidden';
      if (scrollbarWidth) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    }
    if (!element.open) element.showModal();
  }, [modalStatus]);

  useEffect(() => {
    if (modalStatus === 'opening') {
      const trigger = roleTriggerRef.current;
      const card = dialogWindowRef.current;
      const backdrop = dialogBackdropRef.current;
      if (!trigger || !card) {
        openingCompleteRef.current = true;
        if (backdrop) {
          backdrop.hidden = false;
          backdrop.style.opacity = '1';
        }
        setModalStatus('open');
        return;
      }

      const morph = RM.morph(
        trigger,
        card,
        backdrop ? { backdrop } : undefined,
      );
      dialogMorphRef.current = morph;
      openingCompleteRef.current = false;
      let active = true;
      void morph.open().then(() => {
        if (!active) return;
        openingCompleteRef.current = true;
        if (pendingCloseRef.current) {
          pendingCloseRef.current = false;
          setModalStatus('closing');
        } else {
          setModalStatus('open');
        }
      });
      return () => {
        active = false;
      };
    }

    if (modalStatus !== 'closing') return;
    const morph = dialogMorphRef.current;
    let active = true;
    void (morph ? morph.close() : Promise.resolve()).then(() => {
      if (!active) return;
      dialogMorphRef.current = null;
      setModalRole(null);
      setModalStatus('closed');
    });
    return () => {
      active = false;
    };
  }, [modalStatus]);

  useEffect(() => {
    if (modalStatus === 'opening' || modalStatus === 'closing') {
      window.dispatchEvent(new Event('rhea:interactive-reset'));
    }
  }, [modalStatus]);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    roleTriggerRef.current = null;
    setModalRole(null);
    setDialogKind('signIn');
    setModalStatus('closed');
  }, [pathname]);

  useEffect(() => () => {
    const previousLock = bodyLockRef.current;
    if (previousLock) {
      document.body.style.overflow = previousLock.overflow;
      document.body.style.paddingRight = previousLock.paddingRight;
      bodyLockRef.current = null;
    }
    if (dialogRef.current?.open) dialogRef.current.close();
  }, []);

  function chooseRole(role: Role, trigger: HTMLButtonElement) {
    pendingCloseRef.current = false;
    setSelectedRole(role);
    roleTriggerRef.current = trigger;
    setModalRole(role);
    setDialogKind(role === 'freelancer' ? 'launchingSoon' : 'signIn');
    setModalStatus('opening');
  }

  function closeDialog() {
    if (modalStatus === 'opening') {
      if (openingCompleteRef.current) {
        setModalStatus('closing');
      } else {
        pendingCloseRef.current = true;
      }
    } else if (modalStatus === 'open') {
      setModalStatus('closing');
    }
  }

  function openSignIn(trigger: HTMLButtonElement) {
    pendingCloseRef.current = false;
    setSelectedRole('client');
    roleTriggerRef.current = trigger;
    setModalRole('client');
    setDialogKind('signIn');
    setModalStatus('opening');
  }

  function continueAsClient() {
    setSelectedRole('client');
    setModalRole('client');
    setDialogKind('signIn');
    setModalStatus('open');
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
        modalOpen={modalStatus !== 'closed'}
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

      {modalStatus !== 'closed' && typeof document !== 'undefined' &&
        createPortal(
          <dialog
            ref={dialogRef}
            aria-labelledby="landing-dialog-title"
            data-state={modalStatus}
            className={`landing-dialog inset-0 m-auto h-fit max-h-[92dvh] w-[calc(100%-1rem)] overflow-hidden rounded-3xl border-0 bg-transparent p-0 text-forestDeep ${dialogKind === 'launchingSoon' ? 'max-w-xl' : 'max-w-5xl'}`}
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
            <div
              ref={dialogBackdropRef}
              className="landing-dialog__backdrop"
              aria-hidden="true"
              hidden
              onClick={closeDialog}
            />
            <div
              ref={dialogWindowRef}
              className="landing-dialog__window relative flex max-h-[92dvh] flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl"
            >
              <h2
                id="landing-dialog-title"
                className="sr-only"
              >
                {dialogKind === 'launchingSoon'
                  ? 'Freelancer workspace is launching soon'
                  : 'Client sign in'}
              </h2>
              <div className="landing-dialog__chrome z-20 flex shrink-0 items-center justify-between gap-4 border-b border-forest/15 bg-cream/95 px-5 py-3">
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true" className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-coral" />
                    <span className="h-2.5 w-2.5 rounded-full bg-gold" />
                    <span className="h-2.5 w-2.5 rounded-full bg-forest" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/70">
                    Rhea / {dialogKind === 'launchingSoon' ? 'Freelancer workspace' : 'Client workspace'}
                  </span>
                </span>
                <button
                  type="button"
                  autoFocus
                  aria-label={dialogKind === 'launchingSoon' ? 'Close freelancer launch notice' : 'Close client sign in'}
                  onClick={closeDialog}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {dialogKind === 'launchingSoon' ? (
                  <div className="mx-auto flex flex-col items-center justify-center gap-3 px-5 py-6 text-center sm:px-8 sm:py-8">
                    <svg aria-hidden="true" data-freelancer-reveal="" className="h-[76px] w-[120px] shrink-0" viewBox="0 0 120 76" fill="none">
                      <rect x="8" y="12" width="104" height="56" rx="12" className="fill-forest/5" />
                      <g className="freelancer-reveal__sheet">
                        <rect x="36" y="8" width="48" height="52" rx="6" className="fill-creamSoft stroke-forest/40" strokeWidth="1.4" transform="rotate(9 60 34)" />
                        <rect x="31" y="10" width="48" height="56" rx="6" className="fill-cream stroke-forest" strokeWidth="1.5" />
                        <path d="M39 10V66" className="stroke-coral/55" strokeWidth="1" />
                        <path d="M45 23H66" className="stroke-forest" strokeWidth="2" strokeLinecap="round" />
                        <path d="M45 32H70M45 40H64M45 48H58" className="freelancer-reveal__ink stroke-forest/55" pathLength="1" strokeWidth="1.5" strokeLinecap="round" />
                      </g>
                      <g className="freelancer-reveal__pen">
                        <path d="M60 58L63 49L90 22L96 28L69 55Z" className="fill-gold stroke-forest" strokeWidth="1.4" strokeLinejoin="round" />
                        <path d="M90 22L93 19Q95 17 97 19L100 22Q102 24 100 26L96 28Z" className="fill-coral stroke-forest" strokeWidth="1.4" strokeLinejoin="round" />
                        <path d="M60 58L63 49L69 55Z" className="fill-cream stroke-forest" strokeWidth="1.4" strokeLinejoin="round" />
                      </g>
                    </svg>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-coralInk">Freelancer workspace</p>
                    <h3 aria-hidden="true" className="max-w-md font-display text-2xl font-semibold leading-tight text-forestDeep sm:text-3xl">Freelancer workspace is launching soon</h3>
                    <p className="max-w-lg text-sm leading-relaxed text-forestDeep/75">
                      The freelancer experience is on its way. Continue as a client to explore the workspace.
                    </p>
                    <button
                      type="button"
                      onClick={continueAsClient}
                      className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                    >
                      Continue as client <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <AuthScreen
                    key={modalRole}
                    onSuccess={(user) => {
                      closeDialog();
                      onSuccess(user);
                    }}
                    entering={entering}
                    accountsAvailable={accountsAvailable}
                    embedded
                  />
                )}
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </main>
  );
}
