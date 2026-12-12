'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import PaperCrumple from './PaperCrumple';

// PaperCrumple scales its sheet down to fit (viewport - 48px). Making the overlay
// PAD px bigger than the panel on every side keeps the sheet at exactly 1:1.
const PAD = 24;

/**
 * <PaperSwap ref={ref}>...content that changes...</PaperSwap>
 * ref.current.swap(() => setState(...))  ->  snapshots the old content, applies
 * the update, then crumples the snapshot away to reveal the new content.
 */
const PaperSwap = forwardRef(function PaperSwap(
  { children, crumpleDuration = 0.5, crumpleAmount = 0.9, fadeMs = 260, className = '', style },
  ref
) {
  const hostRef = useRef(null);
  const busy = useRef(false);
  const timers = useRef([]);
  const [sheet, setSheet] = useState(null); // { src, w, h, id }
  const [fading, setFading] = useState(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const swap = useCallback(
    async update => {
      const host = hostRef.current;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!host || busy.current || reduceMotion) {
        update();
        return;
      }
      busy.current = true;

      const { width, height } = host.getBoundingClientRect();
      let src = null;
      try {
        // Must happen BEFORE update(), so we capture the OLD content.
        src = await toPng(host, {
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          cacheBust: true,
          filter: node => !(node.dataset && node.dataset.paperSheet)
        });
      } catch (error) {
        console.warn('PaperSwap could not snapshot the current content; applying the change without animation.', error);
        src = null;
      }

      update();
      if (!src) {
        busy.current = false;
        return;
      }

      setFading(false);
      setSheet({ src, w: Math.round(width), h: Math.round(height), id: Date.now() });

      const crumpleMs = crumpleDuration * 1000 + 120;
      timers.current.push(setTimeout(() => setFading(true), crumpleMs));
      timers.current.push(
        setTimeout(() => {
          setSheet(null);
          setFading(false);
          busy.current = false;
        }, crumpleMs + fadeMs)
      );
    },
    [crumpleDuration, fadeMs]
  );

  useImperativeHandle(ref, () => ({ swap }), [swap]);

  return (
    <div ref={hostRef} className={className} style={{ position: 'relative', ...style }}>
      {children}
      {sheet && (
        <div
          data-paper-sheet="true"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: -PAD,
            top: -PAD,
            width: sheet.w + PAD * 2,
            height: sheet.h + PAD * 2,
            zIndex: 50,
            pointerEvents: 'none',
            opacity: fading ? 0 : 1,
            transition: `opacity ${fadeMs}ms ease-out`
          }}
        >
          <PaperCrumple
            key={sheet.id}
            src={sheet.src}
            width={sheet.w}
            height={sheet.h}
            sceneHeight={sheet.h + PAD * 2}
            style={{ width: '100%', position: 'absolute', inset: 0 }}
            playKey={sheet.id}
            releaseBehavior="stay"
            crumpleAmount={crumpleAmount}
            crumpleDuration={crumpleDuration}
            foldCount={7}
            wrinkleDepth={0.7}
            shadow
            shadowOpacity={0.12}
            draggable={false}
            disabled
          />
        </div>
      )}
    </div>
  );
});

export default PaperSwap;
