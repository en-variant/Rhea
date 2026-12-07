'use client';

import { BookOpen, ChevronDown, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import styles from './welcome.module.css';

function requestIntroExit(target) {
  window.dispatchEvent(
    new CustomEvent('rhea:exit-intro', {
      detail: target ? { target } : undefined,
    }),
  );
}

export default function Home() {
  return (
    <main className={`${styles.root} intro-content`}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="Rhea Notebook home">
          <span className={styles.brandMark} aria-hidden="true">
            <BookOpen size={17} strokeWidth={1.7} />
          </span>
          <span>Rhea Notebook</span>
        </Link>
        <nav className={styles.navigation} aria-label="Main navigation">
          <button type="button" onClick={() => requestIntroExit('how-it-works')}>
            How it works
          </button>
          <button
            type="button"
            className={styles.getStarted}
            onClick={() => requestIntroExit(null)}
          >
            Get started <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </nav>
      </header>

      <section className={styles.hero} aria-labelledby="welcome-title">
        <p className={styles.eyebrow}>
          <span aria-hidden="true" />
          A shared project notebook
        </p>
        <h1 id="welcome-title">
          Welcome to <span>Rhea Notebook</span>
        </h1>
        <p className={styles.description}>
          Turn a project request into a clear brief—with every decision grounded
          in what was actually said.
        </p>
        <button
          type="button"
          className={styles.primaryAction}
          onClick={() => requestIntroExit(null)}
        >
          Get started <ArrowUpRight size={16} aria-hidden="true" />
        </button>
      </section>

      <button
        type="button"
        className={styles.scrollHint}
        onClick={() => requestIntroExit(null)}
        aria-label="Scroll to explore and continue to Rhea Notebook"
      >
        <span>Scroll to explore</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
    </main>
  );
}
