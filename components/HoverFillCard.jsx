'use client';

import { useRef } from 'react';
import './HoverFillCard.css';

const nearestSide = (e, el) => {
  const r = el.getBoundingClientRect();
  const d = {
    left: e.clientX - r.left,
    right: r.right - e.clientX,
    top: e.clientY - r.top,
    bottom: r.bottom - e.clientY
  };
  return Object.keys(d).reduce((a, b) => (d[a] <= d[b] ? a : b));
};

export default function HoverFillCard({
  as: Tag = 'div',
  children,
  fill = '#1f4d3a',
  ink = '#f6f1e4',
  padding = '1rem',
  duration = 420,
  lift = true,
  className = '',
  style,
  onPointerEnter: onPointerEnterProp,
  onPointerLeave: onPointerLeaveProp,
  onFocus: onFocusProp,
  onBlur: onBlurProp,
  onTransitionEnd: onTransitionEndProp,
  ...rest
}) {
  const rootRef = useRef(null);

  const open = side => {
    const el = rootRef.current;
    if (!el) return;
    const state = el.dataset.state;
    if (state !== 'open' && state !== 'leaving') {
      el.dataset.side = side;
      el.dataset.noAnim = '';
      void el.offsetWidth;
      delete el.dataset.noAnim;
    }
    el.dataset.state = 'open';
  };

  const close = side => {
    const el = rootRef.current;
    if (!el || el.dataset.state !== 'open') return;
    el.dataset.side = side;
    el.dataset.state = 'leaving';
  };

  const onPointerEnter = e => {
    if (e.pointerType !== 'touch') open(nearestSide(e, rootRef.current));
    onPointerEnterProp?.(e);
  };

  const onPointerLeave = e => {
    if (e.pointerType !== 'touch') close(nearestSide(e, rootRef.current));
    onPointerLeaveProp?.(e);
  };

  const onFocus = e => {
    if (e.target.matches?.(':focus-visible')) open('left');
    onFocusProp?.(e);
  };

  const onBlur = e => {
    if (!rootRef.current.contains(e.relatedTarget)) close('left');
    onBlurProp?.(e);
  };

  const onTransitionEnd = e => {
    const el = rootRef.current;
    if (e.propertyName === 'clip-path' && el && el.dataset.state === 'leaving') {
      el.dataset.state = 'idle';
    }
    onTransitionEndProp?.(e);
  };

  return (
    <Tag
      ref={rootRef}
      className={`hfc ${className}`}
      data-state="idle"
      data-side="left"
      data-lift={lift ? '' : undefined}
      style={{ '--hfc-fill': fill, '--hfc-ink': ink, '--hfc-pad': padding, '--hfc-ms': `${duration}ms`, ...style }}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      onTransitionEnd={onTransitionEnd}
      {...rest}
    >
      <div className="hfc__base">{children}</div>
      <div
        className="hfc__fill"
        aria-hidden="true"
        ref={el => el && el.setAttribute('inert', '')}
      >
        <div className="hfc__ink">{children}</div>
      </div>
    </Tag>
  );
}
