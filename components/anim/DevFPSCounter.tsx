'use client';

import { useEffect, useState } from 'react';

export function DevFPSCounter() {
  const [fps, setFps] = useState(0);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    let frameCount = 0;
    let startedAt = performance.now();
    let lastUpdatedAt = startedAt;
    let rafId = 0;

    const sample = (now: number) => {
      frameCount += 1;
      if (now - lastUpdatedAt >= 1000) {
        setFps(Math.round(frameCount * 1000 / (now - startedAt)));
        frameCount = 0;
        startedAt = now;
        lastUpdatedAt = now;
      }
      rafId = requestAnimationFrame(sample);
    };

    rafId = requestAnimationFrame(sample);
    return () => cancelAnimationFrame(rafId);
  }, []);

  if (process.env.NODE_ENV !== 'development') return null;

  return (
    <output className="absolute bottom-2 right-2 z-30 rounded border border-neutral-400 bg-white/95 px-2 py-1 font-mono text-[10px] text-neutral-800" aria-live="off" data-testid="dev-fps">
      {fps || '…'} fps
    </output>
  );
}
