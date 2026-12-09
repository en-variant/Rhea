'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, CircleHelp } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LogoIcon } from '@/components/Logo';

const revealDelay = (milliseconds: number): CSSProperties =>
  ({ '--d': `${milliseconds}ms` }) as CSSProperties;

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

export function RheaThreadSlider() {
  const sliderRef = useRef<HTMLElement>(null);
  const [activeStory, setActiveStory] = useState(0);
  const manualStorySelectionRef = useRef(false);

  useEffect(() => {
    const root = sliderRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      const path = root.querySelector<SVGPathElement>('[data-thread-path]');
      if (path) {
        if (typeof path.getTotalLength === 'function') {
          const length = path.getTotalLength();
          gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
          gsap.to(path, {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: root,
              start: 'top 70%',
              end: 'bottom 60%',
              scrub: true,
            },
          });
        }
      }

      const cards = root.querySelectorAll<HTMLElement>('[data-thread-card]');
      if (cards[0]) gsap.from(cards[0], { x: -60, opacity: 0, duration: 0.9, ease: 'power4.out', scrollTrigger: { trigger: cards[0], start: 'top 82%' } });
      if (cards[1]) gsap.from(cards[1], { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.out', scrollTrigger: { trigger: cards[1], start: 'top 82%' } });
      if (cards[2]) gsap.from(cards[2], { rotation: 4, y: 40, opacity: 0, duration: 1, ease: 'back.out(1.7)', scrollTrigger: { trigger: cards[2], start: 'top 82%' } });

      const section02Text = root.querySelector<HTMLElement>('[data-anim="section02-text"]');
      const section02Card = root.querySelector<HTMLElement>('[data-anim="section02-card"]');
      if (section02Text) {
        gsap.set(section02Text, { clipPath: 'inset(0 100% 0 0)', opacity: 1 });
        gsap.to(section02Text, {
          clipPath: 'inset(0 0% 0 0)',
          duration: 0.9,
          ease: 'expo.out',
          scrollTrigger: { trigger: section02Text, start: 'top 78%' },
        });
      }
      if (section02Card) {
        gsap.set(section02Card, { rotateY: -22, x: 45, opacity: 0, transformPerspective: 900 });
        gsap.to(section02Card, {
          rotateY: 0,
          x: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'power4.out',
          scrollTrigger: { trigger: section02Card, start: 'top 78%' },
        });
      }

      const quote = root.querySelector<HTMLElement>('[data-anim="section02-quote"]');
      if (quote) {
        const fullText = quote.textContent ?? '';
        const quoteObj = { i: 0 };
        gsap.set(quote, { textContent: '' });
        gsap.to(quoteObj, {
          i: fullText.length,
          duration: Math.min(1.2, fullText.length / 28),
          ease: 'none',
          scrollTrigger: { trigger: section02Card ?? quote, start: 'top 72%' },
          onUpdate: () => {
            quote.textContent = fullText.slice(0, Math.round(quoteObj.i));
          },
        });
      }
      gsap.from(root.querySelectorAll<HTMLElement>('[data-anim="section02-chip"]'), {
        scale: 0.6,
        opacity: 0,
        duration: 0.5,
        stagger: 0.08,
        ease: 'back.out(1.7)',
        scrollTrigger: { trigger: section02Card ?? root, start: 'top 68%' },
      });
      const handwriting = root.querySelector<HTMLElement>('[data-anim="section02-handwriting"]');
      if (handwriting) {
        gsap.set(handwriting, { clipPath: 'inset(0 100% 0 0)' });
        gsap.to(handwriting, {
          clipPath: 'inset(0 0% 0 0)',
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: { trigger: section02Card ?? handwriting, start: 'top 62%' },
        });
      }
      gsap.from(root.querySelectorAll<HTMLElement>('[data-anim="section02-pill"]'), {
        y: -20,
        opacity: 0,
        scale: 0.8,
        duration: 0.5,
        ease: 'back.out(1.7)',
        scrollTrigger: { trigger: section02Card ?? root, start: 'top 58%' },
      });
    }, root);

    return () => {
      context.revert();
      ScrollTrigger.getAll().forEach((trigger) => {
        if (trigger.trigger instanceof Element && root.contains(trigger.trigger)) trigger.kill();
      });
    };
  }, []);

  useEffect(() => {
    const root = sliderRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const receipt = root.querySelector<HTMLElement>('[data-live-receipt]');
    const badge = receipt?.querySelector<HTMLElement>('[data-live-receipt-badge]');
    const content = receipt?.querySelector<HTMLElement>('[data-live-receipt-content]');
    if (!receipt) return;

    const timeline = gsap.timeline();
    timeline
      .fromTo(receipt, { x: 34, opacity: 0 }, { x: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
    if (content) {
      timeline.fromTo(content, { x: 28, opacity: 0 }, { x: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, '-=0.35');
    }
    if (badge) {
      timeline.fromTo(badge, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(1.7)' }, '-=0.2');
    }
    return () => {
      timeline.kill();
    };
  }, [activeStory]);

  useEffect(() => {
    const root = sliderRef.current;
    if (!root) return;

    let disposed = false;
    let slider: { destroy(): void } | undefined;
    const onProgress = (event: Event) => {
      if (manualStorySelectionRef.current) return;
      const { storyIndex } = (event as CustomEvent<{ storyIndex: number }>).detail;
      setActiveStory(Math.max(0, Math.min(STORY_STEPS.length - 1, storyIndex)));
    };
    root.addEventListener('rhea:rts-progress', onProgress);

    void import('./rhea-thread-slider.js')
      .then(() => {
        if (disposed || !root.isConnected) return;
        const Slider = window.RheaThreadSlider;
        if (!Slider) throw new Error('The Rhea thread slider did not register.');
        slider = new Slider(root, {});
      })
      .catch((error: unknown) => {
        if (disposed) return;
        root.classList.remove('rts-reveal-on');
        root.classList.add('is-static');
        console.error('Unable to initialize the Rhea thread slider.', error);
      });

    return () => {
      disposed = true;
      root.removeEventListener('rhea:rts-progress', onProgress);
      slider?.destroy();
    };
  }, []);

  return (
    <section
      ref={sliderRef}
      id="how-it-works"
      aria-label="The receipt and the story behind it"
      data-rts
      data-rts-manual
      className="relative z-10 border-y border-forest/10 bg-creamSoft/55"
    >
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full opacity-35" preserveAspectRatio="none">
        <path data-thread-path d="M-40,75 C260,20 520,130 780,70 S1220,20 1480,90" fill="none" stroke="#d9654a" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div data-rts-stage>
        <div data-rts-track>
          <div id="receipt" data-rts-slide aria-labelledby="receipt-title">
            <div className="site-container grid w-full items-center gap-6 md:grid-cols-2">
              <div data-anim="section02-text">
                <p data-rts-reveal className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">02 / The receipt</p>
                <h2 id="receipt-title" data-rts-split className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Start with what was actually said.</h2>
                <p data-rts-reveal style={revealDelay(300)} className="mt-5 max-w-lg text-sm leading-relaxed text-forestDeep/75 sm:text-base">Every confirmed detail has a source. Everything else stays open until both sides decide.</p>
                <div data-rts-reveal style={revealDelay(450)} className="mt-8 flex items-center gap-3 text-sm text-forestDeep/70">
                  <LogoIcon size={36} />
                  No quiet assumptions. No invented answers.
                </div>
              </div>

              <div
                data-rts-window
                data-anim="section02-card"
                className="relative overflow-hidden rounded-[2rem] border border-forest/15 bg-forest p-5 text-cream sm:p-8"
              >
                <div className="rts-window__media" aria-hidden="true" />
                <div data-rts-window-inner className="relative">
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
                      <LogoIcon size={44} />
                    </div>

                    <blockquote
                      data-anim="section02-quote"
                      className="py-7 font-display text-2xl leading-snug text-cream sm:py-9 sm:text-3xl"
                    >
                      “I need a landing page for my bakery. Make it feel welcoming.”
                    </blockquote>

                    <div className="grid gap-6 border-t border-cream/15 pt-5 xl:grid-cols-2">
                      <div data-anim="section02-chip" className="rounded-xl border border-cream/10 bg-cream/5 p-4">
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/55">Evidence found</p>
                        <p className="mt-2 flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 text-coral" aria-hidden="true" /> “A landing page”</p>
                      </div>
                      <div data-anim="section02-chip" className="rounded-xl border border-gold/25 bg-gold/10 p-4">
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-cream/65">Needs a conversation</p>
                        <p className="mt-2 flex items-center gap-2 text-sm font-medium"><CircleHelp className="h-4 w-4 text-gold" aria-hidden="true" /> “Welcoming” style</p>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <span data-anim="section02-handwriting" className="font-hand text-xl text-coral">The words stay attached.</span>
                      <span data-anim="section02-pill" className="rounded-full border border-cream/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-cream/70">Receipt 01</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div data-rts-slide aria-labelledby="how-title">
            <div className="site-container grid w-full items-center gap-6 lg:grid-cols-[2fr_1fr]">
              <div>
                <div className="mb-8 max-w-3xl sm:mb-10">
                  <p data-rts-reveal className="font-mono text-[11px] uppercase tracking-[0.16em] text-coralInk">03 / Follow the thread</p>
                  <h2 id="how-title" data-rts-split className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight text-forestDeep sm:text-6xl">Every detail has a story.</h2>
                  <p data-rts-reveal style={revealDelay(300)} className="mt-4 max-w-xl text-sm leading-relaxed text-forestDeep/75 sm:text-base">Follow a request from the words a client shared to the decisions still waiting to be made.</p>
                </div>

                <div data-thread-story-cards className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {STORY_STEPS.map((item, index) => (
                    <article
                      key={item.title}
                      data-thread-card
                      data-story-step={index}
                      data-rts-reveal
                      style={revealDelay(index * 120)}
                      data-interactive-selected={activeStory === index ? 'true' : undefined}
                      role="button"
                      aria-current={activeStory === index ? 'step' : undefined}
                      aria-pressed={activeStory === index}
                      tabIndex={0}
                      onFocus={() => setActiveStory(index)}
                      onMouseEnter={() => setActiveStory(index)}
                      onClick={() => {
                        manualStorySelectionRef.current = true;
                        setActiveStory(index);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          manualStorySelectionRef.current = true;
                          setActiveStory(index);
                        }
                      }}
                      className={`h-full rounded-2xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:p-5 ${
                        activeStory === index
                          ? 'border-forest/30 bg-cream shadow-md'
                          : 'border-forest/10 bg-cream shadow-sm'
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
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <h3 className="font-display text-2xl font-semibold text-forestDeep sm:text-3xl">{item.title}</h3>
                        {activeStory === index && (
                          <Check className="h-5 w-5 shrink-0 text-forest" aria-label="Selected" />
                        )}
                      </div>
                      <p className="mt-2 max-w-md text-sm leading-relaxed text-forestDeep/75 sm:text-base">{item.detail}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div
                data-rts-window
                data-live-receipt
                role="region"
                aria-label="Rhea live receipt"
                className="relative min-h-[25rem] overflow-hidden rounded-[2rem] border border-forest/15 bg-forest p-5 text-cream sm:min-h-[29rem] sm:p-7 lg:min-h-[calc(100svh-8rem)] lg:p-8"
              >
                <div className="rts-window__media" aria-hidden="true" />
                <div data-rts-window-inner className="relative flex h-full min-h-[21rem] flex-col justify-between sm:min-h-[24rem] lg:min-h-[calc(100svh-12rem)]">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cream/65">Rhea · The live receipt</p>
                    <span className="font-mono text-xs text-coral">0{activeStory + 1} / 03</span>
                  </div>

                  <div key={activeStory} data-live-receipt-content className="my-8 rounded-2xl border border-forest/10 bg-cream p-5 text-forestDeep sm:p-7">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-forestDeep/55">Sample client message</p>
                    <p className="mt-5 font-display text-2xl font-medium leading-snug sm:text-3xl">“{STORY_STEPS[activeStory].quote}”</p>
                    <div className="mt-7 border-t border-forest/15 pt-5">
                      <div className="flex items-center justify-between gap-3">
                        <span data-live-receipt-badge className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                          activeStory === 2 ? 'bg-coral/15 text-coralInk' : activeStory === 1 ? 'bg-gold/20 text-forestDeep' : 'bg-forest/10 text-forest'
                        }`}>
                          {activeStory === 0 ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />}
                          {STORY_STEPS[activeStory].title}
                        </span>
                        {activeStory === 0 && <span className="font-mono text-[10px] text-forestDeep/50">SOURCE FOUND</span>}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-forestDeep/75">{STORY_STEPS[activeStory].note}</p>
                    </div>
                  </div>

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
        </div>
      </div>
    </section>
  );
}
