"use client";

/**
 * HeaderRow: a three-slot layout for AppHeader that cannot overlap by construction.
 *
 *   [ logo (never shrinks) ] [ step path (shrinks, scrolls sideways if needed) ] [ actions (never shrink) ]
 *
 * Why the old row collided: the logo could shrink (min-w-0, no shrink-0) while the step path and
 * 5-6 action buttons kept their full width inside a 1200px container with md:flex-nowrap, so the
 * "1. Paste" pill painted on top of the logo. On larger screens only the middle column gives way;
 * on phone widths the path moves below the logo/actions row and gets the full width.
 *
 * Keep your existing <header> (sticky, background, z-index). Put this row inside it in place of the
 * old flex container.
 *
 * Tip for `actions`: hide the text labels below xl so they fit, e.g.
 *   <button><Icon /><span className="hidden xl:inline">Create account</span></button>
 */

import type { ReactNode } from "react";

type HeaderRowProps = {
  logo: ReactNode;
  /** Your <ProgressPath />. */
  progress?: ReactNode;
  /** Guest, Sign in, Options, New, Sign out and so on. */
  actions?: ReactNode;
  className?: string;
};

export function HeaderRow({ logo, progress, actions, className = "" }: HeaderRowProps) {
  return (
    <div
      className={`mx-auto grid w-full max-w-[1200px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 md:gap-5 max-sm:grid-cols-[auto_minmax(0,1fr)] ${className}`}
    >
      <div className="shrink-0 max-sm:col-start-1 max-sm:row-start-1">{logo}</div>

      <div className="min-w-0 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-2 max-sm:w-full">
        <div className="flex w-max min-w-full items-center justify-center">{progress}</div>
      </div>

      <div className="flex shrink-0 items-center gap-2 max-sm:col-start-2 max-sm:row-start-1 max-sm:justify-self-end">{actions}</div>
    </div>
  );
}
