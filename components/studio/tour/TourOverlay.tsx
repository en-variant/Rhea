'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { placeCard, type Box } from './geometry';
import { useSpotlightTracker } from './useSpotlightTracker';

export type Cue = { selector: string; label: string };

type Props = {
  selector: string | null;
  cue: Cue | null;
  keepClear: string[];
  allowClick: boolean;
  reduced: boolean;
  children: ReactNode;
};

const px = (n: number) => `${Math.round(n * 10) / 10}px`;

function layoutBlockers(
  b: Box,
  els: (HTMLDivElement | null)[],
  cover: HTMLDivElement | null,
  allowClick: boolean,
) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const set = (
    e: HTMLDivElement | null,
    x: number,
    y: number,
    w: number,
    h: number,
  ) => {
    if (!e) return;
    e.style.transform = `translate3d(${px(x)},${px(y)},0)`;
    e.style.width = px(Math.max(0, w));
    e.style.height = px(Math.max(0, h));
  };
  set(els[0], 0, 0, vw, b.y);
  set(els[1], b.x + b.w, b.y, vw - (b.x + b.w), b.h);
  set(els[2], 0, b.y + b.h, vw, vh - (b.y + b.h));
  set(els[3], 0, b.y, b.x, b.h);
  if (cover) {
    cover.style.display = allowClick ? 'none' : 'block';
    set(cover, b.x, b.y, b.w, b.h);
  }
}

function cardGoal(card: HTMLElement, spot: Box, keep: string[]) {
  const avoid: Box[] = [];
  for (const sel of keep) {
    const el = document.querySelector(sel);
    if (el) {
      const r = el.getBoundingClientRect();
      avoid.push({ x: r.left, y: r.top, w: r.width, h: r.height });
    }
  }
  const placed = placeCard(
    spot,
    { w: card.offsetWidth, h: card.offsetHeight },
    { w: window.innerWidth, h: window.innerHeight },
    avoid,
  );
  return { x: placed.x, y: placed.y };
}

export function TourOverlay({
  selector,
  cue,
  keepClear,
  allowClick,
  reduced,
  children,
}: Props) {
  const hole = useRef<SVGRectElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const blockers = useRef<(HTMLDivElement | null)[]>([null, null, null, null]);
  const card = useRef<HTMLDivElement>(null);
  const goal = useRef<{ x: number; y: number } | null>(null);
  const spot = useRef<Box | null>(null);
  const cueRing = useRef<HTMLDivElement>(null);
  const cueCap = useRef<HTMLDivElement>(null);
  const live = useRef({ keepClear, allowClick });

  useEffect(() => {
    live.current = { keepClear, allowClick };
  });

  useSpotlightTracker(selector, {
    reduced,
    onFrame: (b) => {
      const h = hole.current;
      if (h) {
        h.setAttribute('x', String(b.x));
        h.setAttribute('y', String(b.y));
        h.setAttribute('width', String(b.w));
        h.setAttribute('height', String(b.h));
      }
      const r = ring.current;
      if (r) {
        r.style.transform = `translate3d(${px(b.x)},${px(b.y)},0)`;
        r.style.width = px(b.w);
        r.style.height = px(b.h);
        r.style.opacity = '1';
      }
      layoutBlockers(b, blockers.current, cover.current, live.current.allowClick);
    },
    onSettled: (b) => {
      spot.current = b;
      if (card.current) {
        goal.current = cardGoal(card.current, b, live.current.keepClear);
      }
    },
  });

  useSpotlightTracker(cue?.selector ?? null, {
    reduced,
    pad: 4,
    tau: 55,
    onFrame: (b) => {
      const r = cueRing.current;
      const c = cueCap.current;
      if (!r || !c) return;
      r.style.display = 'block';
      c.style.display = 'block';
      r.style.transform = `translate3d(${px(b.x)},${px(b.y)},0)`;
      r.style.width = px(b.w);
      r.style.height = px(b.h);
      const w = c.offsetWidth;
      const h = c.offsetHeight;
      const x = Math.min(Math.max(8, b.x), window.innerWidth - w - 8);
      const y =
        b.y - h - 6 >= 8
          ? b.y - h - 6
          : Math.min(b.y + b.h + 6, window.innerHeight - h - 8);
      c.style.transform = `translate3d(${px(x)},${px(y)},0)`;
    },
  });

  useEffect(() => {
    if (cue) return;
    for (const el of [cueRing.current, cueCap.current]) {
      if (el) el.style.display = 'none';
    }
  }, [cue]);

  useEffect(() => {
    let raf = 0;
    let cx = 0;
    let cy = 0;
    let init = false;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const g = goal.current;
      const el = card.current;
      if (!g || !el) return;
      const k =
        reduced || !init ? 1 : 1 - Math.exp(-Math.min(now - last, 48) / 85);
      last = now;
      if (!init) {
        cx = g.x;
        cy = g.y;
        init = true;
        el.style.opacity = '1';
      } else {
        cx += (g.x - cx) * k;
        cy += (g.y - cy) * k;
      }
      el.style.transform = `translate3d(${px(cx)},${px(cy)},0)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  useEffect(() => {
    const el = card.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      if (spot.current) {
        goal.current = cardGoal(el, spot.current, live.current.keepClear);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div data-tour-root className="pointer-events-none fixed inset-0 z-[9999]">
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
        <defs>
          <mask id="rhea-tour-hole" maskUnits="userSpaceOnUse">
            <rect width="100%" height="100%" fill="#fff" />
            <rect ref={hole} rx="14" fill="#000" />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(15,23,17,0.55)"
          mask="url(#rhea-tour-hole)"
        />
      </svg>
      {!selector && <div className="pointer-events-auto absolute inset-0" />}
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          ref={(el) => {
            blockers.current[i] = el;
          }}
          className="pointer-events-auto absolute left-0 top-0"
        />
      ))}
      <div
        ref={cover}
        className="pointer-events-auto absolute left-0 top-0"
      />
      <div
        ref={ring}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 rounded-[14px] border-2 border-[#e0605a] opacity-0"
        style={{ willChange: 'transform,width,height' }}
      />
      <div
        ref={cueRing}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 rounded-xl border-2 border-[#1f5a3c]"
        style={{ display: 'none' }}
      />
      <div
        ref={cueCap}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 max-w-[260px] rounded-md bg-[#1f3d2e] px-2 py-1 text-xs font-medium text-white"
        style={{ display: 'none' }}
      >
        {cue?.label}
      </div>
      <div
        ref={card}
        className="pointer-events-auto absolute left-0 top-0 w-[320px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#f4efdf] p-4 opacity-0 shadow-xl"
        style={{ willChange: 'transform' }}
      >
        {children}
      </div>
    </div>
  );
}
