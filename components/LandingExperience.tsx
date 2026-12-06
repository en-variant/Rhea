'use client';

import { type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight, BookOpen, Check, CircleHelp, UserRound, UsersRound, X } from 'lucide-react';
import { CursorDistortionCanvas } from '@/components/anim/CursorDistortionCanvas';
import { AuthScreen } from '@/components/AuthScreen';
import type { AuthUser } from '@/lib/auth';

type Role = 'client' | 'freelancer';
type Dialog = Role | null;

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
  onSuccess: (user: AuthUser) => void;
}

export function LandingExperience({ onSuccess }: LandingExperienceProps) {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [hoveredRole, setHoveredRole] = useState<Role | null>(null);
  const [focusedRole, setFocusedRole] = useState<Role | null>(null);
  const [activeStory, setActiveStory] = useState(0);
  const [cursorVisible, setCursorVisible] = useState(false);
  const [webglCursorReady, setWebglCursorReady] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogIsModalRef = useRef(false);
  const storyRefs = useRef<Array<HTMLElement | null>>([]);
  const mainRef = useRef<HTMLElement>(null);
  const cursorVisibleRef = useRef(false);
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const cursorAngle = useMotionValue(0);
  const cursorStretchX = useMotionValue(1);
  const cursorStretchY = useMotionValue(1);
  const prefersReducedMotion = useReducedMotion();
  const previousPointerRef = useRef<{ x: number; y: number } | null>(null);
  const { scrollYProgress } = useScroll();
  const scrollProgress = useSpring(scrollYProgress, {
    stiffness: prefersReducedMotion ? 1000 : 120,
    damping: prefersReducedMotion ? 100 : 30,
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

  useLayoutEffect(() => {
    const element = dialogRef.current;
    if (!element) return;

    if (dialog && !dialogIsModalRef.current) {
      if (element.open) element.removeAttribute('open');
      element.showModal();
      dialogIsModalRef.current = true;
    } else if (!dialog) {
      dialogIsModalRef.current = false;
      if (element.open) element.close();
    }
  }, [dialog]);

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

  function chooseRole(role: Role) {
    setSelectedRole(role);
    setDialog(role);
  }

  function moveGlassCursor(event: PointerEvent<HTMLElement>) {
    if (prefersReducedMotion || (event.pointerType !== 'mouse' && event.pointerType !== 'pen')) return;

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
      {!prefersReducedMotion && (
        <CursorDistortionCanvas targetRef={mainRef} onReady={setWebglCursorReady} />
      )}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-coral"
          style={{ scaleX: scrollProgress }}
        />
      )}
      {!prefersReducedMotion && !webglCursorReady && (
        <motion.div
          aria-hidden="true"
          className={`rhea-water-trail pointer-events-none fixed z-[59] h-16 w-16 rounded-full ${cursorVisible ? 'rhea-water-trail--active' : ''}`}
          style={{ left: waterTrailLeft, top: waterTrailTop }}
          animate={{ opacity: cursorVisible ? 0.7 : 0 }}
          transition={{ duration: 0.2 }}
        />
      )}
      {!prefersReducedMotion && !webglCursorReady && (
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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a href="#welcome" className="inline-flex items-center gap-2.5 rounded-lg text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest" aria-label="Rhea Notebook home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-cream">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">Rhea Notebook</span>
          </a>
          <nav aria-label="Main navigation" className="flex items-center gap-3 text-xs font-medium sm:gap-6 sm:text-sm">
            <a href="#how-it-works" className="hidden rounded-md text-forestDeep/80 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest sm:inline">How it works</a>
            <a href="#choose-role" className="rounded-full bg-forest px-4 py-2 text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">Get started</a>
          </nav>
        </div>
      </header>

      <section id="welcome" aria-labelledby="welcome-title" className="relative z-10 flex min-h-[calc(100svh-4rem)] scroll-mt-20 items-center overflow-hidden px-4 py-16 sm:px-6">
        <motion.div aria-hidden="true" style={prefersReducedMotion ? undefined : { y: orbitY }} className="pointer-events-none absolute -right-24 top-12 h-72 w-72 rounded-full border border-gold/35 sm:right-[8%] sm:top-16 sm:h-96 sm:w-96">
          <div className="absolute inset-8 rounded-full border border-forest/10" />
          <div className="absolute inset-20 rounded-full border border-coral/20" />
        </motion.div>
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.7, ease: 'easeOut' }}
          className="relative mx-auto w-full max-w-5xl text-center"
        >
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-forest/15 bg-creamSoft/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-forest">
              <span className="h-2 w-2 rounded-full bg-coral" aria-hidden="true" />
              A shared project notebook
            </p>
            <h1 id="welcome-title" className="mx-auto max-w-5xl font-display text-5xl font-semibold leading-[1.04] tracking-tight text-forestDeep sm:text-7xl lg:text-8xl">
              Welcome to <span className="text-forest">Rhea Notebooke</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-forestDeep/80 sm:text-lg">
              Turn a project request into a clear brief—with every decision grounded in what was actually said.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <a href="#choose-role" className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-sm transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                Choose your role <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a href="#choose-role" className="inline-flex items-center justify-center gap-2 rounded-xl border border-forest/20 bg-cream/70 px-5 py-3 text-sm font-semibold text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                I’m a Client or Freelancer
              </a>
            </div>
            <a href="#choose-role" className="mt-12 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-forestDeep/65 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest">
              Scroll to explore <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
        </motion.div>
      </section>

      <section id="choose-role" aria-labelledby="role-title" className="relative z-10 flex min-h-[calc(100svh-4rem)] scroll-mt-20 items-center px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto w-full max-w-6xl">
          <div className="mx-auto mb-12 max-w-3xl text-center sm:mb-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">01 / Choose your side</p>
            <h2 id="role-title" className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Two sides. One shared understanding.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-forestDeep/75 sm:text-base">Choose a perspective. Rhea brings both people back to the same clear project story.</p>
          </div>
          <div
            data-role-choices
            className="flex flex-col gap-5 sm:flex-row sm:items-stretch sm:gap-8"
            onMouseLeave={() => setHoveredRole(null)}
            onBlur={(event) => {
              const nextTarget = event.relatedTarget;
              if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
                setFocusedRole(null);
              }
            }}
          >
            <motion.button
              type="button"
              aria-label="Choose Client"
              onClick={() => chooseRole('client')}
              onMouseEnter={() => setHoveredRole('client')}
              onFocus={() => setFocusedRole('client')}
              initial={prefersReducedMotion ? false : { opacity: 0, x: -100, rotate: -2 }}
              whileInView={{ opacity: 1, x: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.65, ease: 'easeOut' }}
              className="group relative flex min-h-[19rem] flex-col items-start overflow-hidden rounded-[2rem] border border-forest/20 bg-creamSoft p-6 text-left shadow-sm transition-[flex,box-shadow] duration-500 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest motion-reduce:transition-none sm:min-h-[22rem] sm:flex-1 sm:p-9 sm:hover:flex-[1.14] sm:focus-visible:flex-[1.14]"
            >
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border border-forest/15 transition-transform duration-700 group-hover:rotate-12">
                <span className="absolute inset-8 rounded-full border border-gold/30" />
                <span className="absolute inset-16 rounded-full border border-coral/25" />
              </span>
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-forest text-cream"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
              <span className="relative mt-8 font-mono text-[10px] uppercase tracking-[0.15em] text-forestDeep/60">For the person with the idea</span>
              <span className="relative mt-2 flex w-full items-center justify-between font-display text-3xl font-semibold text-forestDeep sm:text-4xl">Client <ArrowRight className="h-6 w-6 text-forest transition-transform group-hover:translate-x-2" aria-hidden="true" /></span>
              <span className="relative mt-3 max-w-sm text-sm leading-relaxed text-forestDeep/75">Share what you need. See what is understood, and what still needs your voice.</span>
            </motion.button>

            <motion.button
              type="button"
              aria-label="Choose Freelancer"
              onClick={() => chooseRole('freelancer')}
              onMouseEnter={() => setHoveredRole('freelancer')}
              onFocus={() => setFocusedRole('freelancer')}
              initial={prefersReducedMotion ? false : { opacity: 0, x: 100, rotate: 2 }}
              whileInView={{ opacity: 1, x: 0, rotate: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.65, delay: prefersReducedMotion ? 0 : 0.12, ease: 'easeOut' }}
              className="group relative flex min-h-[19rem] flex-col items-start overflow-hidden rounded-[2rem] border border-forest/20 bg-creamSoft p-6 text-left shadow-sm transition-[flex,box-shadow] duration-500 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest motion-reduce:transition-none sm:min-h-[22rem] sm:flex-1 sm:p-9 sm:hover:flex-[1.14] sm:focus-visible:flex-[1.14]"
            >
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full border border-coral/25 transition-transform duration-700 group-hover:-rotate-12">
                <span className="absolute inset-8 rounded-full border border-forest/15" />
                <span className="absolute inset-16 rounded-full border border-gold/30" />
              </span>
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/20 text-coralInk"><UsersRound className="h-5 w-5" aria-hidden="true" /></span>
              <span className="relative mt-8 font-mono text-[10px] uppercase tracking-[0.15em] text-forestDeep/60">For the person doing the work</span>
              <span className="relative mt-2 flex w-full items-center justify-between font-display text-3xl font-semibold text-forestDeep sm:text-4xl">Freelancer <ArrowRight className="h-6 w-6 text-forest transition-transform group-hover:translate-x-2" aria-hidden="true" /></span>
              <span className="relative mt-3 max-w-sm text-sm leading-relaxed text-forestDeep/75">Align on scope, timing, and client decisions before work begins.</span>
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
          <a href="#receipt" className="mx-auto mt-10 flex w-fit items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/60 hover:text-forestDeep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest">
            Follow the thread <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section id="receipt" aria-labelledby="receipt-title" className="relative z-10 scroll-mt-20 border-y border-forest/10 bg-creamSoft/55 px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-16">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">02 / The receipt</p>
            <h2 id="receipt-title" className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Start with what was actually said.</h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-forestDeep/75 sm:text-base">Every confirmed detail has a source. Everything else stays open until both sides decide.</p>
            <div className="mt-8 flex items-center gap-3 text-sm text-forestDeep/70">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest/10 text-forest"><BookOpen className="h-4 w-4" aria-hidden="true" /></span>
              No quiet assumptions. No invented answers.
            </div>
          </div>

          <motion.article
            aria-label="Sample project receipt"
            style={prefersReducedMotion ? undefined : { y: receiptY, rotate: receiptRotate }}
            initial={prefersReducedMotion ? false : { opacity: 0, x: 70 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.65, ease: 'easeOut' }}
            className="relative overflow-hidden rounded-[2rem] border border-forest/15 bg-forest p-5 text-cream shadow-[0_28px_80px_-40px_rgba(20,53,42,0.65)] sm:p-8"
          >
            <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-52 w-52 rounded-full border border-cream/10">
              <div className="absolute inset-8 rounded-full border border-gold/20" />
              <div className="absolute inset-16 rounded-full border border-coral/20" />
            </div>
            <div className="relative">
              <div className="flex items-center justify-between gap-4 border-b border-cream/15 pb-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-cream/60">Sample project · bakery</p>
                  <h3 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">The original request</h3>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream/10 text-coral"><BookOpen className="h-5 w-5" aria-hidden="true" /></span>
              </div>

              <blockquote className="py-7 font-display text-2xl leading-snug text-cream sm:py-9 sm:text-3xl">
                “I need a landing page for my bakery. Make it feel welcoming.”
              </blockquote>

              <div className="grid gap-3 border-t border-cream/15 pt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-cream/10 bg-cream/5 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/55">Evidence found</p>
                  <p className="mt-2 flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 text-coral" aria-hidden="true" /> “A landing page”</p>
                </div>
                <div className="rounded-xl border border-gold/25 bg-gold/10 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/65">Needs a conversation</p>
                  <p className="mt-2 flex items-center gap-2 text-sm font-medium"><CircleHelp className="h-4 w-4 text-gold" aria-hidden="true" /> “Welcoming” style</p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <span className="font-hand text-xl text-coral">The words stay attached.</span>
                <span className="rounded-full border border-cream/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-cream/70">Receipt 01</span>
              </div>
            </div>
          </motion.article>
        </div>
      </section>

      <section id="how-it-works" aria-labelledby="how-title" className="relative z-10 scroll-mt-20 border-y border-forest/10 bg-creamSoft/55 px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 max-w-3xl sm:mb-16">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">03 / Follow the thread</p>
            <h2 id="how-title" className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Every detail has a story.</h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-forestDeep/75 sm:text-base">Follow a request from the words a client shared to the decisions still waiting to be made.</p>
          </div>

          <div className="grid gap-8 md:grid-cols-[0.9fr_1.1fr] md:items-start md:gap-14">
            <div className="order-2 space-y-4 md:order-1 md:space-y-7">
              {STORY_STEPS.map((item, index) => (
                <motion.article
                  key={item.title}
                  ref={(element) => {
                    storyRefs.current[index] = element;
                  }}
                  data-story-step={index}
                  aria-current={activeStory === index ? 'step' : undefined}
                  tabIndex={0}
                  onFocus={() => setActiveStory(index)}
                  onMouseEnter={() => setActiveStory(index)}
                  initial={prefersReducedMotion ? false : { opacity: 0, x: index % 2 === 0 ? -42 : 42 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: 'easeOut' }}
                  className={`rounded-2xl border p-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:p-7 ${
                    activeStory === index
                      ? 'border-forest/30 bg-cream shadow-md'
                      : 'border-forest/10 bg-cream/55'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      index === 2 ? 'bg-coral/15 text-coralInk' : 'bg-forest/10 text-forest'
                    }`}>
                      {index === 0 ? <Check className="h-4 w-4" aria-hidden="true" /> : index === 1 ? <CircleHelp className="h-4 w-4" aria-hidden="true" /> : <span aria-hidden="true">—</span>}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/55">0{index + 1} / 03</span>
                  </div>
                  <h3 className="mt-5 font-display text-2xl font-semibold text-forestDeep sm:text-3xl">{item.title}</h3>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-forestDeep/75 sm:text-base">{item.detail}</p>
                </motion.article>
              ))}
            </div>

            <div className="order-1 md:order-2 md:sticky md:top-24">
              <div role="region" aria-label="Rhea live receipt" className="relative min-h-[25rem] overflow-hidden rounded-[2rem] border border-forest/15 bg-forest p-5 text-cream shadow-[0_28px_80px_-40px_rgba(20,53,42,0.65)] sm:min-h-[29rem] sm:p-8 md:min-h-[calc(100svh-8rem)]">
                <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border border-cream/10">
                  <div className="absolute inset-8 rounded-full border border-gold/20" />
                  <div className="absolute inset-16 rounded-full border border-coral/20" />
                </div>
                <div className="relative flex h-full min-h-[21rem] flex-col justify-between sm:min-h-[24rem] md:min-h-[calc(100svh-12rem)]">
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
              </div>
            </div>
          </div>

          <div className="mt-12 grid gap-5 rounded-2xl border border-forest/15 bg-forest px-6 py-7 text-cream sm:grid-cols-[1fr_auto] sm:items-center sm:px-8">
            <div>
              <p className="font-hand text-2xl text-coral">People make every decision.</p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cream/80">Rhea keeps the client’s words at the center, then helps both sides make the open decisions together.</p>
            </div>
            <a href="#choose-role" className="inline-flex w-fit items-center gap-2 rounded-xl bg-cream px-4 py-2.5 text-sm font-semibold text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream">See your path <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
          </div>
        </div>
      </section>

      <section id="questions" aria-labelledby="questions-title" className="relative z-10 scroll-mt-20 border-t border-forest/10 bg-creamSoft/55 px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">A few good questions</p>
            <h2 id="questions-title" className="mt-3 font-display text-3xl font-semibold text-forestDeep sm:text-4xl">The right details make room for good work.</h2>
            {roleContent ? (
              <p className="mt-4 text-sm leading-relaxed text-forestDeep/75">{roleContent.intro}</p>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-forestDeep/75">Choose Client or Freelancer above to reveal the questions that help your side of the project.</p>
            )}
            {roleContent && <span className="mt-5 inline-flex rounded-full border border-forest/15 bg-cream px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-forestDeep/75">{selectedRole === 'client' ? 'Client perspective' : 'Freelancer perspective'}</span>}
          </div>

          <div aria-live="polite" className="space-y-3">
            {roleContent ? roleContent.questions.map((question, index) => (
              <motion.article
                key={`${selectedRole}-${question.text}`}
                initial={prefersReducedMotion ? false : { opacity: 0, x: index % 2 === 0 ? 32 : -32 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.42, delay: prefersReducedMotion ? 0 : index * 0.1, ease: 'easeOut' }}
                className="flex gap-4 rounded-2xl border border-forest/15 bg-cream p-5 shadow-sm sm:p-6"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gold/20 font-mono text-xs font-semibold text-forestDeep">0{index + 1}</span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-forestDeep sm:text-xl">{question.text}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-forestDeep/70">{question.note}</p>
                </div>
              </motion.article>
            )) : (
              <div className="flex min-h-44 items-center justify-center rounded-2xl border border-dashed border-forest/25 bg-cream/70 p-6 text-center">
                <p className="max-w-sm text-sm leading-relaxed text-forestDeep/65">Your role-tailored questions will appear here after you choose a path.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer id="brand" className="relative z-10 overflow-hidden border-t border-forest/10 px-4 py-12 text-center sm:px-6 sm:py-16">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.65, ease: 'easeOut' }}
          className="mx-auto flex max-w-6xl flex-col items-center"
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
        open={dialog !== null}
        aria-labelledby={dialog === 'client' ? 'client-dialog-title' : 'freelancer-dialog-title'}
        className="landing-dialog m-auto max-h-[92dvh] w-[calc(100%-1rem)] max-w-5xl overflow-hidden rounded-3xl border-0 bg-transparent p-0 text-forestDeep"
        onCancel={(event) => {
          event.preventDefault();
          setDialog(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setDialog(null);
        }}
      >
        {dialog === 'client' && (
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
              <button type="button" autoFocus aria-label="Close client sign in" onClick={() => setDialog(null)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <AuthScreen onSuccess={onSuccess} embedded showWorkspaceSelection={false} />
            </div>
          </div>
        )}
        {dialog === 'freelancer' && (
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
              <button type="button" autoFocus aria-label="Close freelancer notice" onClick={() => setDialog(null)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-forest/20 bg-cream text-forestDeep transition-colors hover:bg-creamSoft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto p-7 sm:p-10">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/20 text-coralInk"><UsersRound className="h-5 w-5" aria-hidden="true" /></span>
              <h2 id="freelancer-dialog-title" className="mt-5 font-display text-3xl font-semibold text-forestDeep">Launching Soon</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-forestDeep/75">The freelancer workspace is on its way. In the meantime, explore the client experience and see how Rhea turns project requests into clear briefs.</p>
              <button type="button" onClick={() => setDialog('client')} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
                View the Client demo <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
