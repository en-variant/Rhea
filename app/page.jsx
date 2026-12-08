'use client';

import { useEffect, useRef } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { gsap } from 'gsap';
import { Logo } from '@/components/Logo';
import styles from './welcome.module.css';

function requestIntroExit() {
  window.dispatchEvent(new CustomEvent('rhea:exit-intro'));
}

export default function Home() {
  const rootRef = useRef(null);
  const heroRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const hero = heroRef.current;
    if (!root || !hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const context = gsap.context(() => {
      const words = hero.querySelectorAll('[data-stamp-word]');
      const logo = hero.querySelector('[data-stamp-mark]');
      const eyebrow = hero.querySelector('[data-intro-eyebrow]');
      const description = hero.querySelector('[data-intro-description]');
      const action = hero.querySelector('[data-magnetic]');
      const background = root.querySelector('[data-hero-background]');
      const edgeMarks = root.querySelectorAll('[data-edge-mark]');
      const scrollHint = root.querySelector('[data-scroll-hint]');
      const timeline = gsap.timeline();

      timeline
        .fromTo(eyebrow, { opacity: 0, y: -12 }, {
          opacity: 1,
          y: 0,
          duration: 0.4,
          ease: 'power2.out',
        }, 0)
        .fromTo(words, {
          opacity: 0,
          y: -34,
          rotationX: 24,
          rotationZ: -3,
          scale: 0.92,
          textShadow: '0 12px 20px rgba(0, 0, 0, 0.38)',
        }, {
          opacity: 1,
          y: 0,
          rotationX: 0,
          rotationZ: 0,
          scale: 1,
          textShadow: '0 0 0 rgba(0, 0, 0, 0)',
          duration: 0.68,
          stagger: 0.14,
          ease: 'back.out(1.6)',
        }, 0.08)
        .fromTo(logo, { opacity: 0, y: -22, rotationZ: -2, scale: 0.94 }, {
          opacity: 1,
          y: 0,
          rotationZ: 0,
          scale: 1,
          duration: 0.7,
          ease: 'back.out(1.5)',
        }, 0.4)
        .fromTo(description, { opacity: 0, y: 12 }, {
          opacity: 1,
          y: 0,
          duration: 0.42,
          ease: 'power2.out',
        }, 0.78)
        .fromTo(action, { opacity: 0, y: 14, scale: 0.96 }, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.48,
          ease: 'back.out(1.5)',
        }, 0.92);

      gsap.to(background, {
        scale: 1.035,
        xPercent: 1,
        yPercent: -1,
        duration: 18,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      gsap.to(edgeMarks, {
        x: 3,
        y: 5,
        opacity: 0.7,
        duration: 3.5,
        repeat: -1,
        yoyo: true,
        stagger: { each: 0.2, from: 'random' },
        ease: 'sine.inOut',
      });
      gsap.to(scrollHint, {
        y: -3,
        opacity: 1,
        duration: 1.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, root);

    return () => context.revert();
  }, []);

  return (
    <main ref={rootRef} className={`${styles.root} intro-content`}>
      <div className={styles.heroBackground} data-hero-background aria-hidden="true" />
      <div className={styles.edgeMarks} aria-hidden="true">
        <ArrowUpRight className={styles.edgeMark} data-edge-mark />
        <ArrowUpRight className={styles.edgeMark} data-edge-mark />
        <ArrowUpRight className={styles.edgeMark} data-edge-mark />
        <ArrowUpRight className={styles.edgeMark} data-edge-mark />
      </div>
      <section ref={heroRef} className={styles.hero} aria-labelledby="welcome-title">
        <p className={styles.eyebrow} data-intro-eyebrow>
          <span aria-hidden="true" />
          A shared project notebook
        </p>
        <h1 id="welcome-title">
          <span className="block text-[0.3em] tracking-normal mb-5">
            <span className={styles.stampWord} data-stamp-word>Welcome</span>{' '}
            <span className={styles.stampWord} data-stamp-word>to</span>
          </span>
          <span className={styles.stampMark} data-stamp-mark>
            <Logo variant="dark" width={370} title="Rhea Notebook" />
          </span>
        </h1>
        <p className={styles.description} data-intro-description>
          Turn a project request into a clear brief—with every decision grounded
          in what was actually said.
        </p>
        <button
          type="button"
          className={styles.primaryAction}
          data-magnetic
          data-focus-style="ink"
          onClick={requestIntroExit}
        >
          <span>Get started</span>
          <span
            aria-hidden="true"
            data-pencil-underline
            className={styles.pencilUnderline}
          />
        </button>
      </section>

      <button
        type="button"
        className={styles.scrollHint}
        data-scroll-hint
        onClick={requestIntroExit}
        aria-label="Scroll to explore and continue to Rhea Notebook"
      >
        <span>Scroll to explore</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
    </main>
  );
}
