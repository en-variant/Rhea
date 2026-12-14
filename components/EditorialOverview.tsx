'use client';

import { useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, Check, CheckCircle2, Sparkles, X } from 'lucide-react';
import { HandUnderline } from '@/components/HandUnderline';

interface EditorialOverviewProps {
  onDemo?: () => void;
  demoLoading?: boolean;
}

const NOISE_SCRAPS = [
  { text: '“make it pop somehow”', x: '4%', y: '10%', rot: -5, dur: 5.4 },
  { text: '“need it asap??”', x: '72%', y: '7%', rot: 4, dur: 6.1 },
  { text: '“like apple but cozy”', x: '80%', y: '34%', rot: -3, dur: 5.8 },
  { text: '“maybe a blog idk”', x: '2%', y: '62%', rot: 3.5, dur: 6.5 },
  { text: '“clean + modern vibes”', x: '76%', y: '78%', rot: -4.5, dur: 5.2 },
] as const;

const STUDIO_SWATCHES = ['#1F4D3A', '#FF6F59', '#D9A441', '#EFE6D0'] as const;

export function EditorialOverview({
  onDemo,
  demoLoading = false,
}: EditorialOverviewProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const [hoveredStep, setHoveredStep] = useState<string | null>(null);
  const [receiptFocused, setReceiptFocused] = useState(false);

  // Cursor spotlight + subtle fluid tracking across the section (Lusion-style)
  const rawX = useMotionValue(50);
  const rawY = useMotionValue(35);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 24 });
  const spotlightBg = useMotionTemplate`radial-gradient(560px circle at ${smoothX}% ${smoothY}%, rgba(255, 111, 89, 0.11), rgba(217, 164, 65, 0.06) 42%, transparent 74%)`;

  // Scroll-linked thread & noise drift
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const threadPathLength = useTransform(scrollYProgress, [0.08, 0.58], [0, 1]);
  const noiseParallaxY = useTransform(scrollYProgress, [0, 1], [24, -24]);

  function handlePointerMove(event: MouseEvent<HTMLElement>) {
    if (prefersReduced || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    rawX.set(((event.clientX - rect.left) / rect.width) * 100);
    rawY.set(((event.clientY - rect.top) / rect.height) * 100);
  }

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="editorial-overview-title"
      onMouseMove={handlePointerMove}
      className="landing-section relative z-10 overflow-hidden border-t border-forest/15 bg-cream/80 backdrop-blur-[2px]"
    >
      {/* Lusion-style cursor spotlight */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background: spotlightBg }}
        />
      )}

      {/* Subtle blueprint dot-grid paper field */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-45"
        style={{
          backgroundImage: 'radial-gradient(rgba(31, 77, 58, 0.09) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Worst-case noisy client fragments drifting in background */}
      <motion.div
        aria-hidden="true"
        style={prefersReduced ? undefined : { y: noiseParallaxY }}
        className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden lg:block"
      >
        {NOISE_SCRAPS.map((scrap, index) => (
          <motion.span
            key={scrap.text}
            style={{ left: scrap.x, top: scrap.y, rotate: scrap.rot }}
            animate={
              prefersReduced
                ? undefined
                : {
                    y: [0, index % 2 === 0 ? -9 : 9, 0],
                    x: [0, index % 2 === 0 ? 6 : -6, 0],
                    rotate: [scrap.rot, scrap.rot + (index % 2 === 0 ? 1.8 : -1.8), scrap.rot],
                  }
            }
            transition={
              prefersReduced
                ? undefined
                : { duration: scrap.dur, repeat: Infinity, ease: 'easeInOut' }
            }
            className="absolute rounded-lg border border-dashed border-forest/20 bg-creamSoft/85 px-2.5 py-1 font-hand text-base text-forestDeep/40 shadow-xs"
          >
            {scrap.text}
          </motion.span>
        ))}

        {/* Scroll-drawn coral thread cutting across the noise */}
        <svg
          viewBox="0 0 1200 700"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full text-coral opacity-35"
        >
          <motion.path
            d="M -40 140 C 260 60, 320 340, 620 260 C 900 185, 940 520, 1240 440"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            style={prefersReduced ? undefined : { pathLength: threadPathLength }}
          />
        </svg>
      </motion.div>

      <div className="site-container relative z-10 space-y-10">
        {/* Editorial Heading + Noise-to-Signal Pill */}
        <div className="relative max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-forest/20 bg-creamSoft/90 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-coralInk shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-coral motion-safe:animate-pulse" aria-hidden="true" />
            <span>From noisy request to confirmed brief</span>
          </div>

          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 48 48"
              className="pointer-events-none absolute -left-12 top-1 hidden h-10 w-10 text-coral/70 lg:block"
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
              className="font-display text-3xl font-semibold leading-[1.12] tracking-tight text-forestDeep sm:text-5xl"
            >
              Turn one messy message into a <HandUnderline>confirmed</HandUnderline> plan and{' '}
              <HandUnderline>sketch</HandUnderline>.
            </h2>
          </div>

          <p className="font-hand text-2xl leading-snug text-forestDeep/85">
            Every detail stays linked to your exact words — never guessed silently.
          </p>
        </div>

        {/* Sticky-note cards for the three steps — interactive, cursor-tilted, with animated visuals */}
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              num: '01',
              title: 'Paste the request',
              body: 'Drop in an email, chat message, or rough note. Rhea highlights what is clear and what is missing.',
              tag: 'Signal from noise',
            },
            {
              num: '02',
              title: 'Answer only what is open',
              body: 'Pick plain-English options with visual previews. Nothing is assumed without your click.',
              tag: 'Zero silent guesses',
            },
            {
              num: '03',
              title: 'Sketch & hand off cleanly',
              body: 'Adjust colours, fonts, and sections in the Studio, then share a printable brief.',
              tag: 'Ready to build',
            },
          ].map((step, index) => {
            const active = hoveredStep === step.num;
            return (
              <motion.article
                key={step.num}
                data-interactive-card="overview-step"
                data-interactive-tilt=""
                initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: prefersReduced ? 0 : 0.45, delay: prefersReduced ? 0 : index * 0.1 }}
                onMouseEnter={() => setHoveredStep(step.num)}
                onMouseLeave={() => setHoveredStep(null)}
                onFocus={() => setHoveredStep(step.num)}
                onBlur={() => setHoveredStep(null)}
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-forest/15 bg-[#FAF6ED] p-6 shadow-sm transition-colors hover:border-coral/50"
              >
                {/* Decorative washi tape accent */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 right-6 h-5 w-14 rotate-2 bg-gold/40"
                  style={{ clipPath: 'polygon(3% 0, 100% 8%, 96% 100%, 0 92%)' }}
                />

                <div data-interactive-surface="" className="relative flex h-full flex-col justify-between space-y-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        data-interactive-decoration=""
                        className="inline-flex font-hand text-[28px] leading-none font-bold text-coralInk"
                      >
                        {step.num}
                      </span>
                      <span className="rounded-full border border-forest/15 bg-cream px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-forestDeep/70">
                        {step.tag}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-forestDeep">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-forestDeep/80">
                      {step.body}
                    </p>
                  </div>

                  {/* Step-specific creative micro-animation */}
                  <div className="rounded-2xl border border-forest/12 bg-cream/90 p-3">
                    {step.num === '01' && (
                      <div className="space-y-2" aria-hidden="true">
                        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-forestDeep/60">
                          <span>Messy input</span>
                          <span className={active ? 'text-forest font-semibold' : ''}>
                            {active ? 'Highlighted' : 'Scanning…'}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <motion.span
                            animate={prefersReduced ? undefined : active ? { scale: 1.04 } : { opacity: [0.65, 1, 0.65] }}
                            transition={{ duration: 2.2, repeat: active ? 0 : Infinity }}
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] transition-colors ${
                              active ? 'bg-forest text-cream' : 'bg-forest/12 text-forest'
                            }`}
                          >
                            “menu” ✓
                          </motion.span>
                          <motion.span
                            animate={prefersReduced ? undefined : active ? { x: [0, -2, 2, 0] } : undefined}
                            transition={{ duration: 0.35 }}
                            className="rounded-md border border-dashed border-coral/50 bg-coral/15 px-2 py-0.5 font-mono text-[10px] text-coralInk"
                          >
                            “modern?”
                          </motion.span>
                          <span className="rounded-md bg-gold/25 px-2 py-0.5 font-mono text-[10px] text-forestDeep">
                            no blog ×
                          </span>
                        </div>
                      </div>
                    )}

                    {step.num === '02' && (
                      <div className="space-y-2" aria-hidden="true">
                        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-forestDeep/60">
                          <span>Pick one option</span>
                          <span>Confirmed</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <motion.div
                            animate={prefersReduced ? undefined : { scale: active ? 1.03 : 1 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                            className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[10px] font-medium transition-colors ${
                              active
                                ? 'border-forest bg-forest text-cream'
                                : 'border-forest/25 bg-creamSoft text-forestDeep'
                            }`}
                          >
                            <span>A · 1 Page</span>
                            <Check className="h-3 w-3" />
                          </motion.div>
                          <div className="flex items-center justify-between rounded-lg border border-forest/15 bg-white/70 px-2 py-1.5 text-[10px] text-forestDeep/65">
                            <span>B · 5 Pages</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {step.num === '03' && (
                      <div className="space-y-2" aria-hidden="true">
                        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-forestDeep/60">
                          <span>Studio tokens</span>
                          <span>Hand-off</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex -space-x-1.5">
                            {STUDIO_SWATCHES.map((swatch, idx) => (
                              <motion.span
                                key={swatch}
                                animate={
                                  prefersReduced
                                    ? undefined
                                    : active
                                      ? { x: idx * 3, y: idx % 2 === 0 ? -2 : 2 }
                                      : { x: 0, y: 0 }
                                }
                                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                                className="h-6 w-6 rounded-full border-2 border-cream shadow-xs"
                                style={{ backgroundColor: swatch }}
                              />
                            ))}
                          </div>
                          <span className="rounded-md border border-forest/20 bg-creamSoft px-2 py-1 font-mono text-[10px] text-forestDeep">
                            brief.md
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        {/* Heroic Dark-Forest Proof Receipt + Washi-taped Role Cards */}
        <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
          <motion.div
            data-interactive-card="receipt"
            data-interactive-tilt=""
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: prefersReduced ? 0 : 0.45 }}
            className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-forest/20 bg-forest p-6 text-cream shadow-lg"
          >
            {/* Subtle concentric notebook rings */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full border border-cream/10"
            >
              <div className="absolute inset-6 rounded-full border border-gold/20" />
              <div className="absolute inset-12 rounded-full border border-coral/25" />
            </div>

            <div data-interactive-surface="" className="relative space-y-4">
              <div className="flex items-center justify-between border-b border-dashed border-cream/25 pb-3 font-mono text-[11px] uppercase tracking-wider text-cream/75">
                <span>PROOF RECEIPT</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-gold/15 px-2.5 py-0.5 text-[10px] text-cream">
                  <CheckCircle2 className="h-3 w-3 text-gold" aria-hidden="true" />
                  CONFIRMED
                </span>
              </div>

              <p className="text-sm leading-relaxed text-cream/90">
                Client wrote:{' '}
                <button
                  type="button"
                  onMouseEnter={() => setReceiptFocused(true)}
                  onMouseLeave={() => setReceiptFocused(false)}
                  onFocus={() => setReceiptFocused(true)}
                  onBlur={() => setReceiptFocused(false)}
                  onClick={() => setReceiptFocused((v) => !v)}
                  className="inline-block rounded-lg bg-cream/15 px-2 py-1 text-left font-medium text-cream underline decoration-coral decoration-2 underline-offset-4 transition-colors hover:bg-coral/25 focus-visible:bg-coral/25 focus-visible:outline-2 focus-visible:outline-cream cursor-pointer"
                >
                  &ldquo;We need a menu and a contact form, no blog.&rdquo;
                </button>
              </p>

              {/* Animated parsed receipt breakdown */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <motion.span
                  animate={prefersReduced ? undefined : { scale: receiptFocused ? 1.05 : 1 }}
                  className="inline-flex items-center gap-1 rounded-full border border-cream/25 bg-cream/12 px-2.5 py-1 font-mono text-[11px] text-cream"
                >
                  <Check className="h-3 w-3 text-gold" aria-hidden="true" />
                  Menu added
                </motion.span>
                <motion.span
                  animate={prefersReduced ? undefined : { scale: receiptFocused ? 1.05 : 1 }}
                  transition={{ delay: 0.04 }}
                  className="inline-flex items-center gap-1 rounded-full border border-cream/25 bg-cream/12 px-2.5 py-1 font-mono text-[11px] text-cream"
                >
                  <Check className="h-3 w-3 text-gold" aria-hidden="true" />
                  Contact form added
                </motion.span>
                <motion.span
                  animate={
                    prefersReduced
                      ? undefined
                      : receiptFocused
                        ? { x: [0, -3, 3, 0] }
                        : undefined
                  }
                  transition={{ duration: 0.3 }}
                  className="inline-flex items-center gap-1 rounded-full border border-coral/50 bg-coral/20 px-2.5 py-1 font-mono text-[11px] text-cream line-through decoration-coral decoration-2"
                >
                  <X className="h-3 w-3 text-coral" aria-hidden="true" />
                  Blog left out
                </motion.span>
              </div>

              <AnimatePresence mode="wait">
                <motion.p
                  key={receiptFocused ? 'active' : 'idle'}
                  initial={prefersReduced ? false : { opacity: 0.7, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-hand text-[22px] text-coral"
                >
                  Menu &amp; Contact added as solid. Blog left out.
                </motion.p>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* For clients / For freelancers paper notes */}
          <div className="grid gap-4 sm:grid-cols-2">
            <motion.div
              data-interactive-card="role-note"
              data-interactive-tilt=""
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: prefersReduced ? 0 : 0.45, delay: 0.08 }}
              className="relative flex flex-col justify-between rounded-3xl border border-forest/15 bg-creamSoft/85 p-5 shadow-sm"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-6 h-5 w-16 -rotate-2 bg-gold/45"
                style={{ clipPath: 'polygon(3% 0, 100% 6%, 97% 100%, 0 94%)' }}
              />
              <div data-interactive-surface="" className="space-y-2 pt-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-coralInk">
                  Perspective 01
                </span>
                <p className="font-hand text-[26px] leading-tight font-bold text-forestDeep">
                  For clients
                </p>
                <p className="text-xs leading-relaxed text-forestDeep/85">
                  See what you are asking for in real pages before anyone writes code.
                </p>
              </div>
              <div className="mt-4 border-t border-dashed border-forest/15 pt-3 font-mono text-[10px] text-forestDeep/65">
                Clear previews · Zero guesswork
              </div>
            </motion.div>

            <motion.div
              data-interactive-card="role-note"
              data-interactive-tilt=""
              initial={prefersReduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: prefersReduced ? 0 : 0.45, delay: 0.16 }}
              className="relative flex flex-col justify-between rounded-3xl border border-forest/15 bg-creamSoft/85 p-5 shadow-sm"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 left-6 h-5 w-16 rotate-2 bg-coral/40"
                style={{ clipPath: 'polygon(3% 0, 100% 6%, 97% 100%, 0 94%)' }}
              />
              <div data-interactive-surface="" className="space-y-2 pt-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-coralInk">
                  Perspective 02
                </span>
                <p className="font-hand text-[26px] leading-tight font-bold text-forestDeep">
                  For freelancers
                </p>
                <p className="text-xs leading-relaxed text-forestDeep/85">
                  Receive a verified brief with receipts, open questions, and design tokens.
                </p>
              </div>
              <div className="mt-4 border-t border-dashed border-forest/15 pt-3 font-mono text-[10px] text-forestDeep/65">
                Protected scope · Clean handoff
              </div>
            </motion.div>
          </div>
        </div>

        {/* Rich Forest Tour CTA Banner */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: prefersReduced ? 0 : 0.45 }}
          className="relative overflow-hidden rounded-3xl border border-forest/20 bg-forest px-6 py-6 text-cream shadow-md sm:px-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              background:
                'radial-gradient(circle at 85% 20%, rgba(255, 111, 89, 0.35), transparent 50%)',
            }}
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-gold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Interactive walkthrough
              </span>
              <p className="font-display text-xl font-semibold text-cream sm:text-2xl">
                Ready to try it with a sample request?
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onDemo && (
                <button
                  type="button"
                  onClick={() => onDemo()}
                  disabled={demoLoading}
                  className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-coral px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-coral/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream cursor-pointer"
                >
                  <span>Start the 3-minute tour</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </button>
              )}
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
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-cream/30 bg-cream/10 px-4 py-2.5 text-sm font-semibold text-cream hover:bg-cream/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                Judge tour
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
