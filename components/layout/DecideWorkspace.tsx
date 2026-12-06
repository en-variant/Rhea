'use client';

import type { CSSProperties, ReactNode } from 'react';

interface DecideWorkspaceProps {
  children: ReactNode;
  stageOpen: boolean;
  stageWidthPercent: number;
}

export function DecideWorkspace({ children, stageOpen, stageWidthPercent }: DecideWorkspaceProps) {
  return (
    <div
      className={`decide-workspace relative h-full min-h-0 overflow-hidden${stageOpen ? ' decide-stage-open' : ''}`}
      style={{ '--stage-w': `${stageWidthPercent}%` } as CSSProperties}
    >
      {children}
    </div>
  );
}
