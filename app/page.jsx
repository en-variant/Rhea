'use client';

import { Button } from '@/components/ui/Button';


import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { Logo } from '@/components/Logo';
import styles from './welcome.module.css';

function requestIntroExit() {
  window.dispatchEvent(new CustomEvent('rhea:exit-intro'));
}

export default function Home() {
  return (
    <main className={`${styles.root} intro-content`}>
      <div className={styles.heroBackground} aria-hidden="true" />
      <div className={styles.edgeMarks} aria-hidden="true">
        <ArrowUpRight className={styles.edgeMark} />
        <ArrowUpRight className={styles.edgeMark} />
        <ArrowUpRight className={styles.edgeMark} />
        <ArrowUpRight className={styles.edgeMark} />
      </div>
      <section className={styles.hero} aria-labelledby="welcome-title">
        <p className={styles.eyebrow}>
          <span aria-hidden="true" />
          A shared project notebook
        </p>
        <h1 id="welcome-title">
          <span className="block text-[0.3em] tracking-normal mb-5">Welcome to</span>
          <Logo variant="dark" width={370} title="Rhea Notebook" />
        </h1>
        <p className={styles.description}>
          Turn a project request into a clear brief—with every decision grounded
          in what was actually said.
        </p>
        <Button
          type="button"
          className={styles.primaryAction}
          onClick={requestIntroExit}
        >
          Get started
        </Button>
      </section>

      <Button
        type="button"
        className={styles.scrollHint}
        onClick={requestIntroExit}
        aria-label="Scroll to explore and continue to Rhea Notebook"
      >
        <span>Scroll to explore</span>
        <ChevronDown size={16} aria-hidden="true" />
      </Button>
    </main>
  );
}
