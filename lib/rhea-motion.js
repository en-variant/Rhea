/* Rhea Motion v1 — framework-free helpers (use inside client components / event handlers). */
(function (g) {
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = { out: 'cubic-bezier(.16,1,.3,1)', inOut: 'cubic-bezier(.7,0,.2,1)' };
  const commit = (fn) => new Promise((r) => { fn(); requestAnimationFrame(() => requestAnimationFrame(r)); });

  /* 1. ROCKET — pops out of a button, wobbles, launches. onLaunch fires mid-takeoff (navigate there). */
  const ROCKET = '<svg viewBox="0 0 48 96" width="40" height="80"><path class="rm-flame" d="M18 70q6 34 12 0z" fill="#ffb347"/><path d="M24 0c14 14 16 40 12 62H12C8 40 10 14 24 0z" fill="#f4efe2" stroke="#173f2f" stroke-width="3"/><circle cx="24" cy="32" r="7" fill="#f06a5b" stroke="#173f2f" stroke-width="3"/><path d="M12 48L0 68l12-4zM36 48l12 20-12-4z" fill="#f06a5b" stroke="#173f2f" stroke-width="3" stroke-linejoin="round"/></svg>';
  const puff = (x, y, s = 14) => {
    const p = document.createElement('i'); p.className = 'rm-puff';
    Object.assign(p.style, { left: x - s / 2 + 'px', top: y - s / 2 + 'px', width: s + 'px', height: s + 'px' });
    document.body.append(p);
    p.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 70}px,40px) scale(${1.6 + Math.random()})`, opacity: 0 }], { duration: 600 + Math.random() * 300, easing: 'ease-out' }).finished.then(() => p.remove());
  };
  async function rocket(btn, o = {}) {
    if (reduce()) { if (o.onLaunch) o.onLaunch(); return; }
    const b = btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + 6;
    const el = document.createElement('div'); el.className = 'rm-rocket'; el.innerHTML = ROCKET;
    Object.assign(el.style, { left: x - 20 + 'px', top: y - 76 + 'px' }); document.body.append(el);
    btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08,.84)' }, { transform: 'scale(.97,1.05)' }, { transform: 'none' }], { duration: 450, easing: ease.out });
    for (let i = 0; i < 6; i++) puff(x + (Math.random() - .5) * b.width * .6, y + 4);
    await el.animate([{ transform: 'translateY(60px) scale(.2)', opacity: 0 }, { transform: 'translateY(-18px) scale(1.15) rotate(-7deg)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: ease.out, fill: 'forwards' }).finished;
    await el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(0)' }], { duration: 300 }).finished;
    const t = setInterval(() => { const r = el.getBoundingClientRect(); puff(r.left + 20, r.bottom - 4, 12 + Math.random() * 10); }, 45);
    setTimeout(() => o.onLaunch && o.onLaunch(), 250);
    await el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(8px) scaleY(.94)', offset: .15 }, { transform: `translateY(-${y + 140}px) scaleY(1.25)` }], { duration: 750, easing: 'cubic-bezier(.5,0,1,.55)', fill: 'forwards' }).finished;
    clearInterval(t); el.remove();
  }

  /* 2. FLIP SWAP — whole card turns edge-on, content swaps, turns back. dir:1 forward, -1 backward. */
  async function flipSwap(el, mutate, o = {}) {
    if (reduce()) return mutate();
    const d = o.dir || 1, r = o.axis === 'X' ? 'rotateX' : 'rotateY', T = (a) => `perspective(1400px) ${r}(${a}deg)`;
    const a1 = el.animate([{ transform: T(0), opacity: 1 }, { transform: T(-90 * d), opacity: .5 }], { duration: 320, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' });
    await a1.finished; await mutate();
    const a2 = el.animate([{ transform: T(90 * d), opacity: .5 }, { transform: T(0), opacity: 1 }], { duration: 460, easing: ease.out });
    a1.cancel(); await a2.finished;
  }

  /* 3. TYPE INTO — fast typewriter for inputs/textareas. Fires real input events (React-safe). Stops if the user types. */
  const setVal = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
  function typeInto(el, text, o = {}) {
    if (el.__rmStop) el.__rmStop();
    if (reduce()) { setVal(el, text); return Promise.resolve(); }
    const cps = o.cps || 110; let i = 0, acc = 0, dead = false, last = performance.now();
    el.classList.add('rm-typing'); el.focus({ preventScroll: true }); setVal(el, '');
    return new Promise((res) => {
      const stop = () => { dead = true; el.classList.remove('rm-typing'); el.removeEventListener('keydown', stop); el.__rmStop = null; res(); };
      el.__rmStop = stop; el.addEventListener('keydown', stop);
      (function tick(t) {
        if (dead) return;
        acc += (t - last) / 1000 * cps * (.6 + Math.random() * .8); last = t;
        const n = Math.floor(acc);
        if (n) { acc -= n; i = Math.min(text.length, i + n); setVal(el, text.slice(0, i)); el.scrollTop = el.scrollHeight; }
        if (i < text.length) requestAnimationFrame(tick);
        else stop();
      })(last);
    });
  }

  /* 3b. BACKSPACE OUT — erases existing text smoothly from the end. React-safe. */
  function backspaceOut(el, o = {}) {
    if (el.__rmStop) el.__rmStop();
    const current = el.value || '';
    if (!current || reduce()) {
      if (current) setVal(el, '');
      return Promise.resolve();
    }
    const dur = Math.max(120, o.durationMs || 240);
    const startLen = current.length;
    const started = performance.now();
    let dead = false;
    el.classList.add('rm-typing');
    return new Promise((res) => {
      const stop = () => {
        dead = true;
        el.classList.remove('rm-typing');
        el.removeEventListener('keydown', stop);
        el.__rmStop = null;
        res();
      };
      el.__rmStop = stop;
      el.addEventListener('keydown', stop);
      (function tick(now) {
        if (dead) return;
        const progress = Math.min(1, (now - started) / dur);
        const eased = 1 - Math.pow(1 - progress, 2);
        const remaining = Math.max(0, Math.round(startLen * (1 - eased)));
        if (remaining !== el.value.length) {
          setVal(el, el.value.slice(0, remaining));
        }
        if (progress < 1 && remaining > 0) requestAnimationFrame(tick);
        else {
          if (el.value.length) setVal(el, '');
          stop();
        }
      })(started);
    });
  }

  /* 4. MORPH — Lusion-reel style: card grows out of the trigger, edges bend in an S-wave, then flatten. */
  const wave = (a) => `M0,${a}C.33,0 .66,${2 * a} 1,${a}L1,${1 - a}C.66,1 .33,${1 - 2 * a} 0,${1 - a}Z`;
  function wavePath() {
    let s = document.getElementById('rm-wave-svg');
    if (!s) { s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'rm-wave-svg'; s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute'; s.innerHTML = '<clipPath id="rm-wave" clipPathUnits="objectBoundingBox"><path/></clipPath>'; document.body.append(s); }
    return s.querySelector('path');
  }
  function morph(trigger, card, o = {}) {
    const dur = o.duration || 950, path = wavePath(), bd = o.backdrop; let t = 0, raf, dx, dy, sx, sy;
    const kids = () => [...card.children];
    const apply = (p) => {
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, k = 1 - e;
      card.style.transform = `perspective(1200px) translate(${dx * k}px,${dy * k}px) scale(${sx + (1 - sx) * e},${sy + (1 - sy) * e}) rotateX(${26 * k}deg) rotateZ(${-4 * k}deg)`;
      path.setAttribute('d', wave(.2 * Math.sin(Math.PI * p)));
      const f = Math.min(1, Math.max(0, (p - .5) / .4)); kids().forEach((c) => (c.style.opacity = f));
      if (bd) bd.style.opacity = p;
    };
    const clear = () => { card.style.transform = card.style.clipPath = ''; kids().forEach((c) => (c.style.opacity = '')); if (bd) bd.style.opacity = ''; };
    const go = (to) => new Promise((res) => {
      cancelAnimationFrame(raf); const from = t, s = performance.now(), d = Math.max(1, dur * Math.abs(to - from));
      (function f(n) {
        t = from + (to - from) * Math.min(1, (n - s) / d);
        apply(t);
        if (t === to) res();
        else raf = requestAnimationFrame(f);
      })(s);
    });
    return {
      async open() {
        card.hidden = false; if (bd) bd.hidden = false;
        if (reduce()) return;
        card.style.transform = ''; const a = trigger.getBoundingClientRect(), b = card.getBoundingClientRect();
        dx = a.left + a.width / 2 - (b.left + b.width / 2); dy = a.top + a.height / 2 - (b.top + b.height / 2); sx = a.width / b.width; sy = a.height / b.height;
        card.style.clipPath = 'url(#rm-wave)'; t = 0; apply(0); await go(1); clear();
      },
      async close() {
        if (!reduce()) { card.style.clipPath = 'url(#rm-wave)'; t = 1; apply(1); await go(0); clear(); }
        card.hidden = true; if (bd) bd.hidden = true;
      },
    };
  }

  const RM = { rocket, flipSwap, typeInto, backspaceOut, morph, commit };
  if (typeof module !== 'undefined') module.exports = RM; else g.RheaMotion = RM;
})(typeof window !== 'undefined' ? window : globalThis);
