'use client';

import { useRef, type ReactNode } from 'react';
import { useCanvasTokens } from './useCanvasTokens';
import './canvas.css';

interface CanvasRootProps {
  pageName: string;
  editMode: boolean;
  children: ReactNode;
}

export function CanvasRoot({ pageName, editMode, children }: CanvasRootProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  useCanvasTokens(rootRef);

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={`Page preview: ${pageName}`}
      data-testid="canvas-root"
      data-edit={editMode ? 'true' : 'false'}
      className="studio-canvas"
    >
      {children}
    </div>
  );
}
