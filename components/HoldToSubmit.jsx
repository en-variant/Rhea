'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import './HoldToSubmit.css';

/**
 * Hold-to-confirm button. Press and hold (mouse, touch, or Space/Enter) until the
 * fill completes to fire onComplete. Letting go early drains the fill back.
 */
export default function HoldToSubmit({
  children = 'Review my request',
  holdLabel = 'Keep holding…',
  busyLabel = 'Checking what you actually said…',
  duration = 900,
  disabled = false,
  busy = false,
  onComplete,
  icon = null,
  className = '',
  style
}) {
  const [phase, setPhase] = useState('idle');
  const holdTimer = useRef(null);
  const resetTimer = useRef(null);
  const inputRef = useRef(null);
  const pointerIdRef = useRef(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const locked = disabled || busy;

  const cancel = useCallback((input = null) => {
    if ((input === 'pointer' || input === 'key') && inputRef.current !== input) return;
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
      setPhase('idle');
    }
    inputRef.current = null;
    pointerIdRef.current = null;
  }, []);

  const begin = useCallback((input) => {
    if (locked || holdTimer.current) return false;
    clearTimeout(resetTimer.current);
    inputRef.current = input;
    setPhase('holding');
    holdTimer.current = setTimeout(() => {
      holdTimer.current = null;
      inputRef.current = null;
      pointerIdRef.current = null;
      setPhase('done');
      onCompleteRef.current?.();
      resetTimer.current = setTimeout(() => setPhase('idle'), 700);
    }, duration);
    return true;
  }, [locked, duration]);

  useEffect(() => {
    if (locked) cancel();
  }, [locked, cancel]);

  useEffect(() => {
    if (phase !== 'holding') return undefined;
    const cancelWhenHidden = () => {
      if (document.hidden) cancel();
    };
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancelWhenHidden);
    return () => {
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', cancelWhenHidden);
    };
  }, [phase, cancel]);

  useEffect(
    () => () => {
      clearTimeout(holdTimer.current);
      clearTimeout(resetTimer.current);
    },
    []
  );

  const onPointerDown = (event) => {
    if (event.button !== 0 || !event.isPrimary || locked) return;
    if (!begin('pointer')) return;
    pointerIdRef.current = event.pointerId;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const endPointer = (event) => {
    if (event.pointerId !== pointerIdRef.current) return;
    pointerIdRef.current = null;
    cancel('pointer');
  };

  const onKeyDown = (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) begin('key');
    } else if (event.key === 'Escape') {
      cancel();
    }
  };

  const onKeyUp = (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      cancel('key');
    }
  };

  const label = busy ? busyLabel : phase === 'holding' ? holdLabel : children;

  return (
    <button
      type="button"
      className={`hold-submit ${className}`}
      style={{ '--hs-ms': `${duration}ms`, ...style }}
      data-phase={busy ? 'busy' : phase}
      aria-disabled={locked || undefined}
      aria-busy={busy || undefined}
      aria-label={busy ? busyLabel : `${children}. Press and hold to confirm.`}
      onPointerDown={onPointerDown}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onPointerLeave={(event) => {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) return;
        endPointer(event);
      }}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={cancel}
      onClick={(event) => event.preventDefault()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span className="hold-submit__fill" aria-hidden="true" />
      <span className="hold-submit__label">
        {busy && <span className="hold-submit__spinner" aria-hidden="true" />}
        {label}
        {!busy && icon}
      </span>
    </button>
  );
}
