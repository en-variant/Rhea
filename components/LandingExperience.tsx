'use client';

import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight, BookOpen, Check, CircleHelp, UserRound, UsersRound, X } from 'lucide-react';
import Link from 'next/link';
import { getLandingRevealProps } from '@/components/anim/LandingReveal';
import { CursorDistortionCanvas } from '@/components/anim/CursorDistortionCanvas';
import { AuthScreen } from '@/components/AuthScreen';
import type { AuthUser } from '@/lib/auth';

type Role = 'client' | 'freelancer';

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

const STORY_STEPS = [
  {
    title: 'Confirmed',
    detail: 'Rhea finds the exact words behind every confirmed detail.',
    note: 'This detail came straight from the request.',
    quote: 'I need a landing page for my bakery.',
  },
  {
    title: 'Unclear',
    detail: 'A vague phrase becomes a question instead of a guess.',
    note: '“Welcoming” could mean a few different things.',
    quote: 'Make it feel welcoming.',
  },
  {
    title: 'Missing',
    detail: 'If nobody has decided yet, the gap stays visible.',
    note: 'No date was mentioned in the request.',
    quote: 'Timeline and deadline',
  },
] as const;



interface LandingExperienceProps {
  loaderDone: boolean;
  onSuccess: (user: AuthUser) => void;
}

export function LandingExperience({ loaderDone, onSuccess }: LandingExperienceProps) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalRole, setModalRole] = useState<Role | null>(null);
  const [hoveredRole, setHoveredRole] = useState<Role | null>(null);
  const [focusedRole, setFocusedRole] = useState<Role | null>(null);
  const [activeStory, setActiveStory] = useState(0);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [webglCursorReady, setWebglCursorReady] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const roleTriggerRef = useRef<HTMLButtonElement>(null);
  const storyRefs = useRef<Array<HTMLElement | null>>([]);
  const mainRef = useRef<HTMLElement>(null);
  const cursorVisibleRef = useRef(false);
  const previousPointerRef = useRef<{ x: number; y: number } | null>(null);
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const cursorAngle = useMotionValue(0);
  const cursorStretchX = useMotionValue(1);
  const cursorStretchY = useMotionValue(1);
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = prefersReducedMotion ?? false;
  const [heroScope, animateHero] = useAnimate<HTMLDivElement>();
  const { scrollYProgress } = useScroll();
  const scrollProgress = useSpring(scrollYProgress, {
    stiffness: reducedMotion ? 1000 : 120,
    damping: reducedMotion ? 100 : 30,
    restDelta: 0.001,
  });
  const orbitY = useTransform(scrollYProgress, [0, 0.18], [0, 56]);
  const receiptY = useTransform(scrollYProgress, [0.24, 0.52], [26, -26]);
  const receiptRotate = useTransform(scrollYProgress, [0.24, 0.52], [1, -1]);
  const lensX = useSpring(cursorX, { stiffness: 440, damping: 42 });
  const lensY = useSpring(cursorY, { stiffness: 440, damping: 42 });
  const waterTrailX = useSpring(cursorX, { stiffness: 105, damping: 24 });
  const waterTrailY = useSpring(cursorY, { stiffness: 105, damping: 24 });
  const waterTrailLeft = useTransform(waterTrailX, (value) => value - 8);
  const waterTrailTop = useTransform(waterTrailY, (value) => value - 8);
  const lensAngle = useSpring(cursorAngle, { stiffness: 190, damping: 22 });
  const lensScaleX = useSpring(cursorStretchX, { stiffness: 230, damping: 20 });
  const lensScaleY = useSpring(cursorStretchY, { stiffness: 230, damping: 20 });

  useEffect(() => {
    if (!loaderDone || reducedMotion) return;

    const timeline = animateHero(
      [
        ['[data-hero-title]', { opacity: 1, visibility: 'visible', y: 0 }, { duration: 0.9, ease: [0.33, 1, 0.68, 1] }],
        ['[data-hero-copy]', { opacity: 1, visibility: 'visible', y: 0 }, { duration: 0.9, ease: [0.33, 1, 0.68, 1], at: '-0.2' }],
        ['[data-hero-option-left]', { opacity: 1, visibility: 'visible', x: 0 }, { duration: 0.9, ease: [0.33, 1, 0.68, 1], at: '-0.2' }],
        ['[data-hero-option-right]', { opacity: 1, visibility: 'visible', x: 0 }, { duration: 0.9, ease: [0.33, 1, 0.68, 1], at: '<' }],
        ['[data-hero-scroll]', { opacity: 1, visibility: 'visible', y: 0 }, { duration: 0.9, ease: [0.33, 1, 0.68, 1], at: '-0.2' }],
      ],
      { autoplay: true },
    );

    return () => timeline.stop();
  }, [animateHero, loaderDone, reducedMotion]);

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

  useEffect(() => {
    const updateActiveStory = () => {
      const markerY = window.innerHeight * 0.32;
      let nearestIndex = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;

      storyRefs.current.forEach((element, index) => {
        if (!element) return;
        const distance = Math.abs(element.getBoundingClientRect().top - markerY);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });

      setActiveStory(nearestIndex);
    };

    updateActiveStory();
    window.addEventListener('scroll', updateActiveStory, { passive: true });
    return () => window.removeEventListener('scroll', updateActiveStory);
  }, []);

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

  function moveGlassCursor(event: PointerEvent<HTMLElement>) {
    if (reducedMotion || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;

    cursorX.set(event.clientX - 28);
    cursorY.set(event.clientY - 28);
    const previousPointer = previousPointerRef.current;
    if (previousPointer) {
      const deltaX = event.clientX - previousPointer.x;
      const deltaY = event.clientY - previousPointer.y;
      const distance = Math.hypot(deltaX, deltaY);
      if (distance > 0) {
        const stretch = 1 + Math.min(distance / 80, 0.4);
        cursorAngle.set(Math.atan2(deltaY, deltaX) * (180 / Math.PI));
        cursorStretchX.set(stretch);
        cursorStretchY.set(1 / Math.sqrt(stretch));
      }
    }
    previousPointerRef.current = { x: event.clientX, y: event.clientY };
    if (!cursorVisibleRef.current) {
      cursorVisibleRef.current = true;
      setCursorVisible(true);
    }
  }

  function hideGlassCursor() {
    cursorVisibleRef.current = false;
    previousPointerRef.current = null;
    cursorStretchX.set(1);
    cursorStretchY.set(1);
    setCursorVisible(false);
  }

  const roleContent = selectedRole ? ROLE_QUESTIONS[selectedRole] : null;
  const previewRole = hoveredRole ?? focusedRole;

  return (
    <main
      ref={mainRef}
      className="relative isolate overflow-x-clip"
      onPointerMove={moveGlassCursor}
      onPointerLeave={hideGlassCursor}
    >
      {!reducedMotion && (
        <CursorDistortionCanvas targetRef={mainRef} onReady={setWebglCursorReady} />
      )}
      {!reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-coral"
          style={{ scaleX: scrollProgress }}
        />
      )}
      {!reducedMotion && !webglCursorReady && (
        <motion.div
          aria-hidden="true"
          className={`rhea-water-trail pointer-events-none fixed z-[59] h-16 w-16 rounded-full ${cursorVisible ? 'rhea-water-trail--active' : ''}`}
          style={{ left: waterTrailLeft, top: waterTrailTop }}
          animate={{ opacity: cursorVisible ? 0.7 : 0 }}
          transition={{ duration: 0.2 }}
        />
      )}
      {!reducedMotion && !webglCursorReady && (
        <motion.div
          aria-hidden="true"
          className={`rhea-glass-cursor pointer-events-none fixed z-[60] h-14 w-14 rounded-full border border-white/75 backdrop-blur-md ${cursorVisible ? 'rhea-glass-cursor--active' : ''}`}
          style={{ left: lensX, top: lensY, rotate: lensAngle, scaleX: lensScaleX, scaleY: lensScaleY }}
          animate={{ opacity: cursorVisible ? 1 : 0 }}
          transition={{ duration: 0.18 }}
        >
          <span className="absolute left-2 top-2 h-3 w-3 rounded-full bg-white/80 blur-[1px]" />
          <span className="absolute inset-2 rounded-full border border-forest/15" />
        </motion.div>
      )}
      <header className="sticky top-0 z-30 border-b border-forest/15 bg-cream/95 backdrop-blur-md">
        <div className="site-container flex items-center justify-between gap-4 py-3">
          <Link
            href="/#welcome"
            onClick={(event) => {
              if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return;
              }
              event.preventDefault();
              window.history.replaceState(null, '', '/#welcome');
              document.getElementById('welcome')?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
                block: 'start',
              });
            }}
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

      <section id="welcome" aria-labelledby="welcome-title" className="landing-section relative z-10 flex min-h-[calc(100svh-4rem)] scroll-mt-20 items-center overflow-hidden">
        <motion.div aria-hidden="true" style={reducedMotion ? undefined : { y: orbitY }} className="pointer-events-none absolute -right-24 top-12 h-72 w-72 rounded-full border border-gold/35 sm:right-[8%] sm:top-16 sm:h-96 sm:w-96">
          <div className="absolute inset-8 rounded-full border border-forest/10" />
          <div className="absolute inset-20 rounded-full border border-coral/20" />
        </motion.div>
        <motion.div
          ref={heroScope}
          className="site-container relative text-center"
        >
            <p data-entrance="" data-hero-title="" className="mb-5 inline-flex items-center gap-2 rounded-full border border-forest/15 bg-creamSoft/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-forest">
              <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" />
              A shared project notebook
            </p>
            <h1 data-entrance="" data-hero-title="" id="welcome-title" className="mx-auto max-w-5xl font-display text-5xl font-semibold leading-[1.04] tracking-tight text-forestDeep sm:text-7xl lg:text-8xl">
              Welcome to <span className="text-forest">Rhea Notebooke</span>
            </h1>
            <p data-entrance="" data-hero-copy="" className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-forestDeep/80 sm:text-lg">
              Turn a project request into a clear brief—with every decision grounded in what was actually said.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a data-entrance="" data-hero-option-left="" href="#choose-role" className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-sm transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                Choose your role <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a data-entrance="" data-hero-option-right="" href="#role-title" className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest/20 bg-cream/70 px-5 py-3 text-sm font-semibold text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                I’m a Client or Freelancer
              </a>
            </div>
            <a data-entrance="" data-hero-scroll="" href="#choose-role" className="mt-12 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-forestDeep/65 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest">
              Scroll to explore <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
        </motion.div>
      </section>

      <section id="choose-role" aria-labelledby="role-title" className="landing-section relative z-10 flex min-h-[calc(100svh-4rem)] scroll-mt-20 items-center">
        <div className="site-container">
          <motion.div {...getLandingRevealProps('down', reducedMotion, loaderDone, { distance: 80 })} className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">01 / Choose your side</p>
            <h2 id="role-title" className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Two sides. One shared understanding.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-forestDeep/75 sm:text-base">Choose a perspective. Rhea brings both people back to the same clear project story.</p>
          </motion.div>
          <div
            data-role-choices
            data-selected={selectedRole ?? undefined}
            className="grid grid-cols-1 gap-6 sm:grid-cols-2"
            onMouseLeave={() => setHoveredRole(null)}
            onBlur={(event) => {
              const nextTarget = event.relatedTarget;
              if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                setFocusedRole(null);
              }
            }}
          >
            <motion.button
              {...getLandingRevealProps('left', reducedMotion, loaderDone)}
              type="button"
              aria-label="Choose Client"
              aria-pressed={selectedRole === 'client'}
              data-interactive-card="role"
              data-interactive-tilt=""
              data-interactive-selected={selectedRole === 'client' ? 'true' : undefined}
              onClick={(event) => chooseRole('client', event.currentTarget)}
              onMouseEnter={() => setHoveredRole('client')}
              onFocus={() => setFocusedRole('client')}
              className="group relative flex h-full min-h-[22rem] flex-col items-start overflow-hidden rounded-[2rem] border border-forest/20 bg-creamSoft p-8 text-left shadow-sm transition-shadow duration-500 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest motion-reduce:transition-none"
            >
              <span aria-hidden="true" data-interactive-decoration="" className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border border-forest/15 transition-transform duration-700 group-hover:rotate-12">
                <span data-interactive-decoration="" className="absolute inset-8 rounded-full border border-gold/30" />
                <span data-interactive-decoration="" className="absolute inset-16 rounded-full border border-coral/25" />
              </span>
              <div data-interactive-surface="" className="relative z-10 flex w-full flex-1 flex-col items-start">
                <span data-interactive-decoration="" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-cream"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
                <span className="mt-6 font-mono text-[10px] uppercase tracking-[0.15em] text-forestDeep/60">For the person with the idea</span>
                <span className="mt-2 flex w-full items-center justify-between font-display text-3xl font-semibold text-forestDeep sm:text-4xl">Client <ArrowRight className="h-6 w-6 text-forest transition-transform" aria-hidden="true" /></span>
                <span className="mt-3 max-w-sm text-sm leading-relaxed text-forestDeep/75">Share what you need. See what is understood, and what still needs your voice.</span>
              </div>
              {selectedRole === 'client' && (
                <motion.span
                  aria-hidden="true"
                  data-role-check=""
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.35, ease: [0.34, 1.56, 0.64, 1] }}
                  className="absolute right-8 top-8 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-coral text-cream"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              )}
            </motion.button>

            <motion.button
              {...getLandingRevealProps('right', reducedMotion, loaderDone)}
              type="button"
              aria-label="Choose Freelancer"
              aria-pressed={selectedRole === 'freelancer'}
              data-interactive-card="role"
              data-interactive-tilt=""
              data-interactive-selected={selectedRole === 'freelancer' ? 'true' : undefined}
              onClick={(event) => chooseRole('freelancer', event.currentTarget)}
              onMouseEnter={() => setHoveredRole('freelancer')}
              onFocus={() => setFocusedRole('freelancer')}
              className="group relative flex h-full min-h-[22rem] flex-col items-start overflow-hidden rounded-[2rem] border border-forest/20 bg-creamSoft p-8 text-left shadow-sm transition-shadow duration-500 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest motion-reduce:transition-none"
            >
              <span aria-hidden="true" data-interactive-decoration="" className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border border-coral/25 transition-transform duration-700 group-hover:-rotate-12">
                <span data-interactive-decoration="" className="absolute inset-8 rounded-full border border-forest/15" />
                <span data-interactive-decoration="" className="absolute inset-16 rounded-full border border-gold/30" />
              </span>
              <div data-interactive-surface="" className="relative z-10 flex w-full flex-1 flex-col items-start">
                <span data-interactive-decoration="" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/20 text-coralInk"><UsersRound className="h-5 w-5" aria-hidden="true" /></span>
                <span className="mt-6 font-mono text-[10px] uppercase tracking-[0.15em] text-forestDeep/60">For the person doing the work</span>
                <span className="mt-2 flex w-full items-center justify-between font-display text-3xl font-semibold text-forestDeep sm:text-4xl">Freelancer <ArrowRight className="h-6 w-6 text-forest transition-transform" aria-hidden="true" /></span>
                <span className="mt-3 max-w-sm text-sm leading-relaxed text-forestDeep/75">Align on scope, timing, and client decisions before work begins.</span>
              </div>
              {selectedRole === 'freelancer' && (
                <motion.span
                  aria-hidden="true"
                  data-role-check=""
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: reducedMotion ? 0 : 0.35, ease: [0.34, 1.56, 0.64, 1] }}
                  className="absolute right-8 top-8 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-coral text-cream"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              )}
            </motion.button>
          </div>
          <AnimatePresence mode="wait">
            {previewRole && (
              <motion.aside
                key={previewRole}
                role="region"
                aria-label={`${previewRole === 'client' ? 'Client' : 'Freelancer'} role preview`}
                aria-live="polite"
                aria-atomic="true"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 10, scale: 0.98 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.22, ease: 'easeOut' }}
                className="pointer-events-none fixed bottom-5 left-4 right-4 z-40 overflow-hidden rounded-2xl border border-forest/20 bg-cream shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 sm:w-80"
              >
                <div className="landing-dialog__chrome flex items-center gap-2.5 border-b border-forest/15 bg-creamSoft/90 px-4 py-2.5">
                  <span aria-hidden="true" className="flex gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-coral" />
                    <span className="h-2 w-2 rounded-full bg-gold" />
                    <span className="h-2 w-2 rounded-full bg-forest" />
                  </span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.13em] text-forestDeep/70">
                    Rhea / {previewRole === 'client' ? 'Client' : 'Freelancer'} preview
                  </span>
                </div>
                <div className="p-4">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-coralInk">
                    {previewRole === 'client' ? 'For the person with the idea' : 'For the person doing the work'}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-forestDeep/75">
                    {ROLE_QUESTIONS[previewRole].intro}
                  </p>
                  <div className="mt-3 rounded-xl border border-forest/10 bg-creamSoft/80 p-3">
                    <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-forestDeep/55">
                      First question · 01 / 03
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug text-forestDeep">
                      {ROLE_QUESTIONS[previewRole].questions[0].text}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-forestDeep/65">
                      {ROLE_QUESTIONS[previewRole].questions[0].note}
                    </p>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
          <motion.a {...getLandingRevealProps('up', reducedMotion, loaderDone)} href="#receipt" className="mx-auto mt-10 flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/60 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest">
            Follow the thread <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.a>
        </div>
      </section>

      <section id="receipt" aria-labelledby="receipt-title" className="landing-section relative z-10 scroll-mt-20 border-y border-forest/10 bg-creamSoft/55">
        <div className="site-container grid items-center gap-6 md:grid-cols-2">
          <div>
            <motion.p {...getLandingRevealProps('left', reducedMotion, loaderDone)} className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">02 / The receipt</motion.p>
            <motion.h2 {...getLandingRevealProps('left', reducedMotion, loaderDone, { distance: 60 })} id="receipt-title" className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Start with what was actually said.</motion.h2>
            <motion.p {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 0.9 })} className="mt-5 max-w-lg text-sm leading-relaxed text-forestDeep/75 sm:text-base">Every confirmed detail has a source. Everything else stays open until both sides decide.</motion.p>
            <motion.div {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 1.05 })} className="mt-8 flex items-center gap-3 text-sm text-forestDeep/70">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest/10 text-forest"><BookOpen className="h-4 w-4" aria-hidden="true" /></span>
              No quiet assumptions. No invented answers.
            </motion.div>
          </div>

          <div data-interactive-card="receipt" data-interactive-tilt="">
            <div data-interactive-surface="" className="rounded-[2rem]">
              <motion.article
                {...getLandingRevealProps('right', reducedMotion, loaderDone, { delay: 0.9 })}
                aria-label="Sample project receipt"
                data-interactive-motion-surface=""
                style={reducedMotion ? undefined : { y: receiptY, rotate: receiptRotate }}
                className="relative overflow-hidden rounded-[2rem] border border-forest/15 bg-forest p-5 text-cream shadow-[0_28px_80px_-40px_rgba(20,53,42,0.65)] sm:p-8"
              >
                <div key="decorative-rings" aria-hidden="true" data-interactive-decoration="" className="pointer-events-none absolute -right-10 -top-12 h-52 w-52 rounded-full border border-cream/10">
                  <div data-interactive-decoration="" className="absolute inset-8 rounded-full border border-gold/20" />
                  <div data-interactive-decoration="" className="absolute inset-16 rounded-full border border-coral/20" />
                </div>
                <div key="receipt-content" className="relative">
              <div className="flex items-center justify-between gap-4 border-b border-cream/15 pb-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-cream/60">Sample project · bakery</p>
                  <h3 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">The original request</h3>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream/10 text-coral"><BookOpen className="h-5 w-5" aria-hidden="true" /></span>
              </div>

              <motion.blockquote {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 1.05 })} className="py-7 font-display text-2xl leading-snug text-cream sm:py-9 sm:text-3xl">
                “I need a landing page for my bakery. Make it feel welcoming.”
              </motion.blockquote>

              <div className="grid gap-6 border-t border-cream/15 pt-5 xl:grid-cols-2">
                <motion.div {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 1.2 })} data-interactive-card="mini" data-interactive-parallax="" className="rounded-xl border border-cream/10 bg-cream/5 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/55">Evidence found</p>
                  <p className="mt-2 flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 text-coral" aria-hidden="true" /> “A landing page”</p>
                </motion.div>
                <motion.div {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 1.35 })} data-interactive-card="mini" data-interactive-parallax="" className="rounded-xl border border-gold/25 bg-gold/10 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/65">Needs a conversation</p>
                  <p className="mt-2 flex items-center gap-2 text-sm font-medium"><CircleHelp className="h-4 w-4 text-gold" aria-hidden="true" /> “Welcoming” style</p>
                </motion.div>
              </div>

              <motion.div {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 1.5 })} className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="font-hand text-xl text-coral">The words stay attached.</span>
                <span className="rounded-full border border-cream/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-cream/70">Receipt 01</span>
              </motion.div>
                </div>
              </motion.article>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="how-title" className="landing-section relative z-10 scroll-mt-20 border-y border-forest/10 bg-creamSoft/55">
        <div className="site-container">
          <div className="mb-12 max-w-3xl sm:mb-16">
            <motion.p {...getLandingRevealProps('left', reducedMotion, loaderDone)} className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">03 / Follow the thread</motion.p>
            <motion.h2 {...getLandingRevealProps('left', reducedMotion, loaderDone, { distance: 80 })} id="how-title" className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Every detail has a story.</motion.h2>
            <motion.p {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: 0.9 })} className="mt-4 max-w-xl text-sm leading-relaxed text-forestDeep/75 sm:text-base">Follow a request from the words a client shared to the decisions still waiting to be made.</motion.p>
          </div>

          <div className="grid gap-6 lg:grid-cols-[2fr_1fr] lg:items-start">
            <div data-thread-story-cards className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              {STORY_STEPS.map((item, index) => (
                <motion.article
                  {...getLandingRevealProps('left', reducedMotion, loaderDone, { delay: index * 0.2 })}
                  key={item.title}
                  ref={(element) => {
                    storyRefs.current[index] = element;
                  }}
                  data-story-step={index}
                  data-interactive-card="story"
                  data-interactive-tilt=""
                  data-interactive-selected={activeStory === index ? 'true' : undefined}
                  role="button"
                  aria-current={activeStory === index ? 'step' : undefined}
                  aria-pressed={activeStory === index}
                  tabIndex={0}
                  onFocus={() => setActiveStory(index)}
                  onMouseEnter={() => setActiveStory(index)}
                  onClick={() => setActiveStory(index)}
                  className={`h-full rounded-2xl border p-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:p-7 ${
                    activeStory === index
                      ? 'border-forest/30 bg-cream shadow-md'
                      : 'border-forest/10 bg-cream/55'
                  }`}
                >
                  <div data-interactive-surface="" className="relative">
                    <div key="story-status" className="flex items-center gap-3">
                      <span data-interactive-decoration="" className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        index === 2 ? 'bg-coral/15 text-coralInk' : 'bg-forest/10 text-forest'
                      }`}>
                        {index === 0 ? <Check className="h-4 w-4" aria-hidden="true" /> : index === 1 ? <CircleHelp className="h-4 w-4" aria-hidden="true" /> : <span aria-hidden="true">—</span>}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/55">0{index + 1} / 03</span>
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-semibold text-forestDeep sm:text-3xl">{item.title}</h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-forestDeep/75 sm:text-base">{item.detail}</p>
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="lg:sticky lg:top-24">
              <div data-interactive-card="receipt" data-interactive-tilt="">
                <div data-interactive-surface="" className="rounded-[2rem]">
                  <motion.div {...getLandingRevealProps('right', reducedMotion, loaderDone)} data-interactive-motion-surface="" role="region" aria-label="Rhea live receipt" className="relative min-h-[25rem] overflow-hidden rounded-[2rem] border border-forest/15 bg-forest p-5 text-cream shadow-[0_28px_80px_-40px_rgba(20,53,42,0.65)] sm:min-h-[29rem] sm:p-8 lg:min-h-[calc(100svh-8rem)]">
                <div aria-hidden="true" data-interactive-decoration="" className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-cream/10">
                  <div data-interactive-decoration="" className="absolute inset-8 rounded-full border border-gold/20" />
                  <div data-interactive-decoration="" className="absolute inset-16 rounded-full border border-coral/20" />
                </div>
                <div className="relative flex h-full min-h-[21rem] flex-col justify-between sm:min-h-[24rem] lg:min-h-[calc(100svh-12rem)]">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream/65">Rhea · The live receipt</p>
                    <span className="font-mono text-xs text-coral">0{activeStory + 1} / 03</span>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeStory}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 18, rotate: -1 }}
                      animate={{ opacity: 1, y: 0, rotate: 0 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12, rotate: 1 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.35, ease: 'easeOut' }}
                      data-interactive-card="mini"
                      data-interactive-parallax=""
                      className="my-8 rounded-2xl border border-forest/10 bg-cream p-5 text-forestDeep shadow-xl sm:p-7"
                    >
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/55">Sample client message</p>
                      <p className="mt-5 font-display text-2xl font-medium leading-snug sm:text-3xl">“{STORY_STEPS[activeStory].quote}”</p>
                      <div className="mt-7 border-t border-forest/15 pt-5">
                        <div className="flex items-center justify-between gap-3">
                          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                            activeStory === 2 ? 'bg-coral/15 text-coralInk' : activeStory === 1 ? 'bg-gold/20 text-forestDeep' : 'bg-forest/10 text-forest'
                          }`}>
                            {activeStory === 0 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />}
                            {STORY_STEPS[activeStory].title}
                          </span>
                          {activeStory === 0 && <span className="font-mono text-[10px] text-forestDeep/50">SOURCE FOUND</span>}
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-forestDeep/75">{STORY_STEPS[activeStory].note}</p>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between border-t border-cream/15 pt-4">
                    <p className="font-hand text-xl text-coral">Nothing quietly assumed.</p>
                    <div className="flex gap-1.5" aria-hidden="true">
                      {STORY_STEPS.map((step, index) => (
                        <span key={step.title} className={`h-1.5 rounded-full transition-all ${activeStory === index ? 'w-7 bg-coral' : 'w-2 bg-cream/35'}`} />
                      ))}
                    </div>
                  </div>
              </div>
              </motion.div>
                </div>
              </div>
            </div>
          </div>

          <motion.div {...getLandingRevealProps('up', reducedMotion, loaderDone)} data-interactive-card="callout" data-interactive-tilt="" className="mt-12 rounded-2xl border border-forest/15 bg-forest px-6 py-7 text-cream sm:px-8">
            <div data-interactive-surface="" className="relative grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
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
              <AuthScreen onSuccess={onSuccess} embedded showWorkspaceSelection={false} />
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
