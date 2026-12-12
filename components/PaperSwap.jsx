'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { getFontEmbedCSS, toPng } from 'html-to-image';
import PaperCrumple from './PaperCrumple';

const PAD = 24;
const PAPER = { foldCount: 7, wrinkleDepth: 0.7, detail: 64, seed: 7 };

const TINY =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const idle = cb =>
  typeof window.requestIdleCallback === 'function'
    ? window.requestIdleCallback(cb, { timeout: 800 })
    : setTimeout(cb, 120);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const inOverlay = node => {
  const el = node && node.nodeType === 1 ? node : node && node.parentElement;
  return !!(el && el.closest && el.closest('[data-paper-sheet],[data-paper-warm]'));
};

const PaperSwap = forwardRef(function PaperSwap(
  {
    children,
    crumpleDuration = 0.38,
    crumpleAmount = 0.9,
    fadeMs = 180,
    snapshotScale = 1,
    className = '',
    style
  },
  ref
) {
  const hostRef = useRef(null);
  const busy = useRef(false);
  const timers = useRef([]);
  const warmedSize = useRef('');
  const snap = useRef({ src: null, w: 0, h: 0, dirty: true, pending: null, fontCss: null, timer: 0 });
  const [sheet, setSheet] = useState(null);
  const [fading, setFading] = useState(false);
  const [warm, setWarm] = useState(null);

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const capture = useCallback(() => {
    const s = snap.current;
    if (s.pending) return s.pending;
    if (prefersReducedMotion()) return Promise.resolve(null);
    const host = hostRef.current;
    if (!host) return Promise.resolve(null);
    s.dirty = false;
    const rect = host.getBoundingClientRect();
    s.pending = (async () => {
      try {
        if (s.fontCss == null) {
          try {
            s.fontCss = await getFontEmbedCSS(host);
          } catch (error) {
            console.warn('PaperSwap could not embed web fonts; continuing without embedded fonts.', error);
            s.fontCss = '';
          }
        }
        const src = await toPng(host, {
          pixelRatio: snapshotScale,
          fontEmbedCSS: s.fontCss,
          filter: n => !(n.dataset && (n.dataset.paperSheet || n.dataset.paperWarm))
        });
        s.src = src;
        s.w = Math.round(rect.width);
        s.h = Math.round(rect.height);
        return src;
      } catch (error) {
        console.warn('PaperSwap could not snapshot the current content; it will retry before the next swap.', error);
        s.dirty = true;
        return null;
      } finally {
        s.pending = null;
      }
    })();
    return s.pending;
  }, [snapshotScale]);

  const markDirty = useCallback(() => {
    const s = snap.current;
    s.dirty = true;
    clearTimeout(s.timer);
    s.timer = setTimeout(() => {
      if (!busy.current) idle(() => capture());
    }, 350);
  }, [capture]);

  useEffect(() => {
    const host = hostRef.current;
    const snapshot = snap.current;
    if (!host) return;
    const onInput = () => markDirty();
    host.addEventListener('input', onInput, true);
    host.addEventListener('change', onInput, true);
    const mo = new MutationObserver(list => {
      if (busy.current) return;
      if (list.every(m => inOverlay(m.target))) return;
      markDirty();
    });
    mo.observe(host, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['class', 'value', 'placeholder', 'disabled', 'aria-checked', 'aria-pressed', 'hidden']
    });
    markDirty();
    return () => {
      host.removeEventListener('input', onInput, true);
      host.removeEventListener('change', onInput, true);
      mo.disconnect();
      clearTimeout(snapshot.timer);
    };
  }, [markDirty]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let t;
    const run = () => {
      const r = host.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      const key = `${w}x${h}`;
      if (w < 8 || h < 8 || warmedSize.current === key) return;
      warmedSize.current = key;
      setWarm({ w, h, key });
      later(() => setWarm(null), 1200);
    };
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => idle(run), 500);
    });
    ro.observe(host);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, []);

  const swap = useCallback(
    async update => {
      const host = hostRef.current;
      if (!host || busy.current || prefersReducedMotion()) {
        update();
        return;
      }
      busy.current = true;
      const s = snap.current;

      if (s.pending) await s.pending;
      if (s.dirty || !s.src) await capture();
      const { src, w, h } = s;

      update();
      if (!src) {
        busy.current = false;
        markDirty();
        return;
      }

      setFading(false);
      setSheet({ src, w, h, id: Date.now() });

      const crumpleMs = crumpleDuration * 1000 + 60;
      later(() => setFading(true), crumpleMs);
      later(() => {
        setSheet(null);
        setFading(false);
        busy.current = false;
        markDirty();
      }, crumpleMs + fadeMs);
    },
    [capture, markDirty, crumpleDuration, fadeMs]
  );

  useImperativeHandle(ref, () => ({ swap, prepare: capture }), [swap, capture]);

  return (
    <div ref={hostRef} className={className} style={{ position: 'relative', ...style }}>
      {children}

      {warm && (
        <div
          data-paper-warm="true"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: -99999,
            top: 0,
            width: warm.w + PAD * 2,
            height: warm.h + PAD * 2,
            pointerEvents: 'none'
          }}
        >
          <PaperCrumple
            key={warm.key}
            src={TINY}
            width={warm.w}
            height={warm.h}
            sceneHeight={warm.h + PAD * 2}
            style={{ width: '100%' }}
            {...PAPER}
            shadow={false}
            draggable={false}
            disabled
          />
        </div>
      )}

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
            {...PAPER}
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
