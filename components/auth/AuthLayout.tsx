import type { ReactNode } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/Logo';

interface AuthLayoutProps {
  headline: string;
  children: ReactNode;
}

const STATEMENTS = [
  'Every requirement gets a receipt',
  'Nothing is guessed',
  'You confirm every decision',
] as const;

export function AuthLayout({ headline, children }: AuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-cream text-forestDeep lg:flex-row">
      {/* Compact mobile header */}
      <header className="flex items-center justify-between border-b border-forest/15 bg-forestDeep px-5 py-4 text-cream lg:hidden">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
          aria-label="Rhea Notebook home"
        >
          <Logo variant="dark" width={120} />
        </Link>
        <span className="font-mono text-xs uppercase tracking-wider text-cream/80">
          Shared brief
        </span>
      </header>

      {/* Left Forest Green panel (~40% on >=1024px) */}
      <aside className="hidden bg-forestDeep text-cream lg:flex lg:w-[40%] lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div>
          <Link
            href="/"
            className="inline-block rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
            aria-label="Rhea Notebook home"
          >
            <Logo variant="dark" width={150} />
          </Link>

          <h1 className="mt-10 font-display text-4xl font-semibold leading-tight tracking-tight text-cream">
            {headline}
          </h1>

          <ul className="mt-8 space-y-4 text-base text-cream/90">
            {STATEMENTS.map((statement) => (
              <li key={statement} className="flex items-center gap-3">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-gold"
                  aria-hidden="true"
                />
                <span>{statement}</span>
              </li>
            ))}
          </ul>

          <p className="mt-8 font-hand text-2xl text-coral">
            Never silently invented by a tool.
          </p>
        </div>

        {/* One static sample receipt card */}
        <div className="mt-10 rounded-2xl border border-cream/20 bg-forest/70 p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-cream/80">
              Sample receipt
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/20 px-3 py-1 font-mono text-xs font-medium text-cream">
              <CheckCircle2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              <span>Confirmed</span>
            </span>
          </div>
          <blockquote className="mt-4 font-display text-lg leading-snug text-cream">
            &ldquo;I need a five-page bakery website with online pre-orders and a pickup calendar.&rdquo;
          </blockquote>
          <p className="mt-3 text-sm text-cream/80">
            Scope: 5 pages · Booking &amp; pre-order flow
          </p>
        </div>
      </aside>

      {/* Right Cream form panel */}
      <main className="flex flex-1 items-center justify-center bg-cream px-5 py-8 sm:px-8 lg:w-[60%] lg:px-12 lg:py-12">
        <div className="w-full max-w-[520px]">{children}</div>
      </main>
    </div>
  );
}
