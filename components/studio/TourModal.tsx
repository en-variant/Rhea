'use client';

import { useEffect, useRef, useState } from 'react';
import { TOUR_STOPS, TOUR_STORAGE_KEY } from '@/lib/studio/copy';
import { SemanticActionButton } from '@/components/anim/SemanticActionButton';

interface TourModalProps {
  open: boolean;
  onClose: () => void;
}

export function TourModal({ open, onClose }: TourModalProps) {
  const [stopIdx, setStopIdx] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cardRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const stop = TOUR_STOPS[stopIdx];
  const isLast = stopIdx === TOUR_STOPS.length - 1;

  const finish = () => {
    if (dontShowAgain && typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    }
    setStopIdx(0);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick tour"
      className="fixed inset-0 z-50 flex items-center justify-center bg-forestDeep/45 p-4"
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        className="w-full max-w-sm rounded-2xl border border-forest/20 bg-cream p-5 text-forestDeep shadow-2xl outline-none"
      >
        <p className="font-mono text-[11px] text-forestDeep/70">
          Tip {stopIdx + 1} of {TOUR_STOPS.length}
        </p>
        <p className="mt-2 text-sm font-medium">{stop.text}</p>

        <label className="mt-4 flex items-center gap-2 text-xs text-forestDeep/80 cursor-pointer">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
          />
          <span>Do not show again</span>
        </label>

        <div className="mt-4 flex items-center justify-between gap-2">
          <SemanticActionButton
            kind="skip"
            variant="ghost"
            className="min-h-10! px-3! py-1.5! text-xs!"
            onClick={finish}
            label="Skip"
          />
          <div className="flex items-center gap-2">
            {stopIdx > 0 ? (
              <SemanticActionButton
                kind="back"
                variant="secondary"
                className="min-h-10! px-3! py-1.5! text-xs!"
                onClick={() => setStopIdx((i) => i - 1)}
                label="Back"
              />
            ) : null}
            <SemanticActionButton
              kind={isLast ? 'fix' : 'go'}
              variant="primary"
              className="min-h-10! px-3.5! py-1.5! text-xs!"
              onClick={() => {
                if (isLast) finish();
                else setStopIdx((i) => i + 1);
              }}
              label={isLast ? 'Done' : 'Next'}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
