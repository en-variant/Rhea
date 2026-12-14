export type Box = { x: number; y: number; w: number; h: number };
export type Side = 'right' | 'left' | 'bottom' | 'top' | 'dock';

const CLIPS = /(auto|scroll|hidden|clip)/;
const SCROLLS = /(auto|scroll)/;

export function clipAncestors(el: Element): HTMLElement[] {
  if (getComputedStyle(el).position === 'fixed') return [];
  const out: HTMLElement[] = [];
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (CLIPS.test(s.overflowX) || CLIPS.test(s.overflowY)) out.push(p);
  }
  return out;
}

export function visibleBox(el: Element, clips: HTMLElement[], pad = 8): Box | null {
  const r = el.getBoundingClientRect();
  let l = r.left, t = r.top, rt = r.right, b = r.bottom;
  for (const c of clips) {
    const cr = c.getBoundingClientRect();
    l = Math.max(l, cr.left); t = Math.max(t, cr.top);
    rt = Math.min(rt, cr.right); b = Math.min(b, cr.bottom);
  }
  const vw = window.innerWidth, vh = window.innerHeight;
  l = Math.max(l, 0); t = Math.max(t, 0); rt = Math.min(rt, vw); b = Math.min(b, vh);
  if (rt - l < 2 || b - t < 2) return null;
  const x = Math.max(4, l - pad), y = Math.max(4, t - pad);
  return { x, y, w: Math.min(vw - 4, rt + pad) - x, h: Math.min(vh - 4, b + pad) - y };
}

export function scrollIntoViewVertical(el: Element, reduced: boolean) {
  const sc = clipAncestors(el).find((a) =>
    SCROLLS.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 1
  );
  if (!sc) return;
  if (sc.scrollLeft !== 0) sc.scrollLeft = 0;
  const c = sc.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const m = 24;
  if (r.top >= c.top + m && r.bottom <= c.bottom - m) return;
  const delta = r.height > c.height - 2 * m
    ? r.top - c.top - m
    : r.top + r.height / 2 - (c.top + c.height / 2);
  sc.scrollTo({ top: sc.scrollTop + delta, left: 0, behavior: reduced ? 'auto' : 'smooth' });
}

const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export function placeCard(
  spot: Box,
  card: { w: number; h: number },
  vp: { w: number; h: number },
  avoid: Box[],
  gap = 16,
) {
  const m = 12;
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(Math.max(v, lo), Math.max(lo, hi));
  const cands: { side: Side; x: number; y: number }[] = [
    { side: 'right', x: spot.x + spot.w + gap, y: spot.y + spot.h / 2 - card.h / 2 },
    { side: 'left', x: spot.x - card.w - gap, y: spot.y + spot.h / 2 - card.h / 2 },
    { side: 'bottom', x: spot.x + spot.w / 2 - card.w / 2, y: spot.y + spot.h + gap },
    { side: 'top', x: spot.x + spot.w / 2 - card.w / 2, y: spot.y - card.h - gap },
    { side: 'dock', x: vp.w - card.w - m, y: vp.h - card.h - m },
  ];
  if (
    avoid.some(
      (a) => a.x <= 0 && a.y <= 0 && a.w >= vp.w && a.h >= vp.h,
    )
  ) {
    return {
      x: vp.w - card.w - m,
      y: vp.h - card.h - m,
      side: 'dock',
      cost: 0,
    };
  }
  let best: { x: number; y: number; side: Side; cost: number } | null = null;
  for (const c of cands) {
    const x = clamp(c.x, m, vp.w - card.w - m);
    const y = clamp(c.y, m, vp.h - card.h - m);
    const box = { x, y, w: card.w, h: card.h };
    const pushed = Math.abs(x - c.x) + Math.abs(y - c.y);
    const cost =
      overlap(box, spot) * 10 +
      avoid.reduce((sum, a) => sum + overlap(box, a), 0) +
      pushed * 40;
    if (!best || cost < best.cost) best = { x, y, side: c.side, cost };
  }
  return best!;
}

export function waitForStableBox(
  el: Element,
  signal: AbortSignal,
  frames = 4,
  timeout = 900,
) {
  return new Promise<void>((resolve) => {
    let last = '';
    let same = 0;
    let raf = 0;
    const t0 = performance.now();
    const done = () => {
      cancelAnimationFrame(raf);
      resolve();
    };
    signal.addEventListener('abort', done, { once: true });
    const tick = () => {
      const r = el.getBoundingClientRect();
      const key = `${r.left | 0},${r.top | 0},${r.width | 0},${r.height | 0}`;
      same = key === last ? same + 1 : 0;
      last = key;
      if (same >= frames || performance.now() - t0 > timeout) return done();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
}

export function waitFor<T extends Element = HTMLElement>(
  sel: string,
  signal: AbortSignal,
  timeout = 1200,
) {
  return new Promise<T | null>((resolve) => {
    const t0 = performance.now();
    let raf = 0;
    const done = (value: T | null) => {
      cancelAnimationFrame(raf);
      resolve(value);
    };
    signal.addEventListener('abort', () => done(null), { once: true });
    const tick = () => {
      const el = document.querySelector<T>(sel);
      if (el) return done(el);
      if (performance.now() - t0 > timeout) return done(null);
      raf = requestAnimationFrame(tick);
    };
    tick();
  });
}
