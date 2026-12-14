'use client';

import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  KeyRound,
  Phone,
  Plus,
  Puzzle,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { BlockType } from '@/lib/studio/schema';

interface UndecidedFeatureRowProps {
  prompt: string;
  label: string;
  blockType: BlockType;
  onAdd: () => void;
  onSkip: () => void;
}

type AnimationPhase = 'idle' | 'adding' | 'skipping';

export function UndecidedFeatureRow({
  prompt,
  label,
  blockType,
  onAdd,
  onSkip,
}: UndecidedFeatureRowProps) {
  const [phase, setPhase] = useState<AnimationPhase>('idle');
  const timerRef = useRef<number | null>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const startAction = (nextPhase: Exclude<AnimationPhase, 'idle'>) => {
    if (phase !== 'idle') return;

    setPhase(nextPhase);
    const callback = nextPhase === 'adding' ? onAdd : onSkip;
    const duration = nextPhase === 'adding' ? 440 : 320;
    const delay = prefersReducedMotion ? 0 : duration;

    if (delay === 0) {
      callback();
      setPhase('idle');
      return;
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      callback();
      setPhase('idle');
    }, delay);
  };

  const renderVisual = () => {
    if (phase !== 'adding') return null;

    if (blockType === 'contactForm') {
      return (
        <span className="socket-feature__visual" aria-hidden="true">
          <Phone className="h-3 w-3" />
          <span className="socket-feature__digits">
            {['1', '2', '3'].map((digit, index) => (
              <span
                key={digit}
                className="socket-feature__digit"
                style={{ animationDelay: `${index * 70}ms` }}
              >
                {digit}
              </span>
            ))}
          </span>
        </span>
      );
    }

    if (blockType === 'blogList') {
      return (
        <span className="socket-feature__visual" aria-hidden="true">
          <span className="socket-feature__cards">
            <span className="socket-feature__card socket-feature__card--back" />
            <span className="socket-feature__card socket-feature__card--middle" />
            <span className="socket-feature__card socket-feature__card--front">
              <FileText className="h-3 w-3" />
            </span>
          </span>
          <span>Post</span>
        </span>
      );
    }

    if (blockType === 'shopGrid') {
      return (
        <span className="socket-feature__visual" aria-hidden="true">
          <ShoppingBag className="socket-feature__shop-bag h-3.5 w-3.5" />
          <span>Shop</span>
        </span>
      );
    }

    if (blockType === 'loginForm') {
      return (
        <span className="socket-feature__visual" aria-hidden="true">
          <UserRound className="h-3 w-3" />
          <KeyRound className="socket-feature__key h-3 w-3" />
          <span>Sign-in</span>
        </span>
      );
    }

    return (
      <span className="socket-feature__visual" aria-hidden="true">
        <Puzzle className="h-3 w-3" />
      </span>
    );
  };

  const skipping = phase === 'skipping';
  const busy = phase !== 'idle';

  return (
    <div
      className={`socket-undecided__row mx-4 my-3 rounded-2xl border-2 border-dashed border-forest/35 bg-cream px-4 py-3.5 text-xs text-forestDeep ${
        skipping ? 'socket-undecided__row--skipping' : ''
      }`}
      data-undecided-feature={blockType}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-medium">
          <Puzzle className="h-4 w-4 text-forest" aria-hidden="true" />
          {prompt}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            aria-busy={phase === 'adding' || undefined}
            onClick={() => startAction('adding')}
            className={`socket-undecided__add inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-medium ${
              phase === 'adding'
                ? 'border-[#1A3C2B] bg-white text-[#153022]'
                : 'border-[#CFD5CB] bg-[#FAF6EC] text-[#1A3C2B] hover:border-[#1A3C2B]/50 hover:bg-white'
            }`}
          >
            <Plus
              className={`socket-undecided__plus h-3.5 w-3.5 shrink-0 ${
                phase === 'adding' ? 'socket-undecided__plus--active' : ''
              }`}
              aria-hidden="true"
            />
            {renderVisual()}
            <span>Add {label}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => startAction('skipping')}
            className="socket-undecided__skip group inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[#2F4538] hover:text-[#153022]"
          >
            <X
              className={`socket-undecided__skip-icon h-3.5 w-3.5 ${
                skipping ? 'socket-undecided__skip-icon--active' : ''
              }`}
              aria-hidden="true"
            />
            <span>Skip for now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
