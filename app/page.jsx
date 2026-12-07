'use client';

import { ArrowUpRight, ChevronDown } from 'lucide-react';
import styles from './welcome.module.css';

function requestIntroExit() {
  window.dispatchEvent(new CustomEvent('rhea:exit-intro'));
}

export default function Home() {
  return (
    <main className={`${styles.root} intro-content`}>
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
          onClick={requestIntroExit}
        >
          Get started <ArrowUpRight size={16} aria-hidden="true" />
        </button>
      </section>

      <button
        type="button"
        className={styles.scrollHint}
        onClick={requestIntroExit}
        aria-label="Scroll to explore and continue to Rhea Notebook"
      >
        <span>Scroll to explore</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
    </main>
  );
}
