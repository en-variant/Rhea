/* ==========================================================================
   Rhea Notebook — Thread Slider v2   (vanilla JS, zero dependencies)

   Fixes vs v1
   - Thread is a 3D tube drawn on ONE canvas behind everything (never over boxes/text)
   - Smooth route: centripetal Catmull-Rom in 3D, re-sampled densely (no kinks)
   - No SVG filters / masks / border-radius animation  => no repaint lag
   - rAF loop sleeps when nothing moves or section is off-screen
   - No layout reads per frame (scroll position + offsets are cached)
   - Boxes, cards and words reveal only AFTER the thread has passed them

   Markup contract (data attributes — your class names don't matter)
     [data-rts]  >  [data-rts-stage]  >  [data-rts-track]  >  [data-rts-slide] x N
       [data-rts-window]            the green card / video box
         [data-rts-window-inner]    wrapper of its content (children auto-reveal)
       [data-rts-reveal]            any element that should appear after the thread
                                    values: (empty)=rise, left, right, scale
       [data-rts-split]             heading that reveals word-by-word
       style="--d:120ms"            optional extra delay on any reveal element
   ========================================================================== */
(() => {
  "use strict";

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- colour helpers ---------- */
  function parseHex(str, fallback) {
    const m = String(str || "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return fallback;
    let h = m[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

  /* ----------------------------------------------------------------------
     THREAD ROUTE  [x, y, z]
       x = slide-widths from the left of the track (0..N)
       y = fraction of stage height
       z = depth: negative = far (thinner, paler, more parallax), positive = near
     The line always renders BEHIND the cards. Re-route freely.
     ---------------------------------------------------------------------- */
  const DEFAULT_ROUTE_2_SLIDES = [
    [-0.15, 0.80, -0.6],
    [0.05, 0.92, -0.4],
    [0.22, 0.82, -0.2],
    [0.33, 0.60, -0.5],
    [0.42, 0.32, -0.9],
    [0.58, 0.10, -0.7],
    [0.80, 0.06, -0.4],
    [0.98, 0.20, -0.2],
    [1.07, 0.42, 0.0],     // round loop at the seam between 02 and 03
    [1.08, 0.62, 0.3],
    [0.98, 0.74, 0.4],
    [0.90, 0.62, 0.1],
    [0.96, 0.48, -0.3],
    [1.10, 0.50, -0.5],
    [1.22, 0.72, -0.6],
    [1.38, 0.90, -0.5],
    [1.56, 0.90, -0.3],
    [1.64, 0.62, -0.6],
    [1.70, 0.30, -0.9],
    [1.84, 0.08, -0.6],
    [1.98, 0.16, -0.3],
    [2.02, 0.48, -0.2],
    [1.96, 0.82, -0.3],
    [1.84, 0.94, -0.1],
    [1.76, 0.84, 0.1],
    [1.84, 0.74, 0.2],
    [1.96, 0.84, 0.0],
    [2.08, 1.00, -0.3],
    [2.16, 1.15, -0.5],
  ];

  /** centripetal Catmull-Rom in 3D -> dense polyline */
  function sampleRoute(P, perSeg) {
    const n = P.length;
    const ext = [
      P[0].map((v, k) => 2 * v - P[1][k]),
      ...P,
      P[n - 1].map((v, k) => 2 * v - P[n - 2][k]),
    ];
    const dist = (a, b) => Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 1e-4, 0.5);
    const out = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = ext[i], p1 = ext[i + 1], p2 = ext[i + 2], p3 = ext[i + 3];
      const t0 = 0, t1 = t0 + dist(p0, p1), t2 = t1 + dist(p1, p2), t3 = t2 + dist(p2, p3);
      for (let s = 0; s < perSeg; s++) {
        const t = lerp(t1, t2, s / perSeg);
        const pt = [0, 0, 0];
        for (let k = 0; k < 3; k++) {
          const A1 = ((t1 - t) / (t1 - t0)) * p0[k] + ((t - t0) / (t1 - t0)) * p1[k];
          const A2 = ((t2 - t) / (t2 - t1)) * p1[k] + ((t - t1) / (t2 - t1)) * p2[k];
          const A3 = ((t3 - t) / (t3 - t2)) * p2[k] + ((t - t2) / (t3 - t2)) * p3[k];
          const B1 = ((t2 - t) / (t2 - t0)) * A1 + ((t - t0) / (t2 - t0)) * A2;
          const B2 = ((t3 - t) / (t3 - t1)) * A2 + ((t - t1) / (t3 - t1)) * A3;
          pt[k] = ((t2 - t) / (t2 - t1)) * B1 + ((t - t1) / (t2 - t1)) * B2;
        }
        out.push(pt);
      }
    }
    out.push(P[n - 1].slice());
    return out;
  }

  class RheaThreadSlider {
    constructor(root, options = {}) {
      if (root.__rts) root.__rts.destroy();
      root.__rts = this;
      this.root = root;
      this.opts = Object.assign(
        {
          mobileBreakpoint: 900,
          route: null,        // custom [[x,y,z],…] or null
          smooth: 6,          // scroll smoothing (higher = snappier)
          maxSkew: 6,         // deg lean while scrolling
          maxTilt: 14,        // deg rotateY on off-centre windows
          holdStart: 0.1,
          holdEnd: 0.14,
          threadStart: 0.2,   // share of thread drawn while the section scrolls into view
          travel: 0.9,        // scroll distance per slide in viewport widths
          threadWidth: 0,     // px; 0 = auto (≈1.3% of viewport height)
          depth: 0.35,        // perspective strength of the thread
          revealLag: 0.012,   // how far behind the thread tip things appear (0..1 of length)
        },
        options
      );

      this.stage = root.querySelector("[data-rts-stage]");
      this.track = root.querySelector("[data-rts-track]");
      this.slides = [...root.querySelectorAll("[data-rts-slide]")];
      this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

      // canvas
      this.canvas = document.createElement("canvas");
      this.canvas.className = "rts-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      this.stage.insertBefore(this.canvas, this.stage.firstChild);
      this.ctx = this.canvas.getContext("2d");

      // windows
      this.windows = [...root.querySelectorAll("[data-rts-window]")].map((el, i) => {
        const sheen = document.createElement("span");
        sheen.className = "rts-sheen";
        sheen.setAttribute("aria-hidden", "true");
        el.appendChild(sheen);
        return {
          el, i, sheen,
          slide: this.slides.findIndex((s) => s.contains(el)),
          inner: el.querySelector("[data-rts-window-inner]"),
          media: el.querySelector(".rts-window__media"),
          rv: 0, on: false, L: 0, box: null,
        };
      });

      this._prepareReveals();

      // state
      this.p = 0; this.draw = 0; this.v = 0; this.skew = 0;
      this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
      this.scrollY = window.scrollY;
      this.visible = true;
      this.running = false;
      this.active = false;
      this.destroyed = false;
      this.last = performance.now();
      this.stats = { frames: 0, ms: 0, max: 0 };

      // bound handlers
      this._loop = this._loop.bind(this);
      this._wake = this._wake.bind(this);
      this._onScroll = () => { this.scrollY = window.scrollY; this._wake(); };
      this._onPointer = (e) => {
        this.pointer.tx = (e.clientX / this.vw - 0.5) * 2;
        this.pointer.ty = (e.clientY / this.vh - 0.5) * 2;
        this._wake();
      };
      this._measure = this.measure.bind(this);

      window.addEventListener("scroll", this._onScroll, { passive: true });
      window.addEventListener("resize", this._measure, { passive: true });
      window.addEventListener("pointermove", this._onPointer, { passive: true });
      window.addEventListener("load", this._measure);
      window.addEventListener("pageshow", this._measure);   // back/forward cache safety
      this.reduced.addEventListener?.("change", this._measure);

      this.io = new IntersectionObserver(
        ([e]) => { this.visible = e.isIntersecting; if (this.visible) this._wake(); },
        { rootMargin: "30% 0px 30% 0px" }
      );
      this.io.observe(root);

      this.ro = new ResizeObserver(() => this._measure());   // fonts/images changing layout
      this.ro.observe(document.documentElement);
      this.ro.observe(this.stage);

      this.root.classList.add("rts-reveal-on");
      this.measure();
      document.fonts?.ready?.then(() => {
        if (!this.destroyed) this.measure();
      });
    }

    /* ---------------- reveal setup ---------------- */
    _prepareReveals() {
      // headline word split
      this.root.querySelectorAll("[data-rts-split]").forEach((el) => {
        if (el.__split || el.children.length) return;
        const txt = el.textContent.trim();
        el.__rtsOriginalText = txt;
        el.setAttribute("aria-label", txt);
        el.textContent = "";
        txt.split(/\s+/).forEach((word, i, arr) => {
          const o = document.createElement("span");
          o.className = "rts-w";
          o.setAttribute("aria-hidden", "true");
          const inn = document.createElement("span");
          inn.className = "rts-w__i";
          inn.style.setProperty("--i", i);
          inn.textContent = word;
          o.appendChild(inn);
          el.appendChild(o);
          if (i < arr.length - 1) el.appendChild(document.createTextNode(" "));
        });
        el.__split = true;
      });

      // children of windows reveal in a stagger after their window
      this.windows.forEach((w) => {
        [...(w.inner || w.el).children].forEach((c, k) => {
          if (c.classList.contains("rts-sheen") || c.classList.contains("rts-window__media")) return;
          if (!c.hasAttribute("data-rts-reveal")) c.setAttribute("data-rts-reveal", "");
          if (!c.style.getPropertyValue("--d")) c.style.setProperty("--d", 160 + k * 90 + "ms");
          c.__winChild = w;
        });
      });

      this.items = [...this.root.querySelectorAll("[data-rts-reveal],[data-rts-split]")].map((el) => ({
        el, L: 0, on: false,
      }));
    }

    /* ---------------- measuring ---------------- */
    _layoutOffset(el) {
      let x = 0, y = 0;
      const w = el.offsetWidth, h = el.offsetHeight;
      while (el && el !== this.track) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return { x, y, w, h };
    }

    measure() {
      if (this.destroyed) return;
      this.vw = this.stage.clientWidth || document.documentElement.clientWidth;
      this.vh = window.innerHeight;
      const wantStatic =
        this.vw < this.opts.mobileBreakpoint || this.reduced.matches || this.slides.length < 2;
      this.root.classList.toggle("is-static", wantStatic);
      this.active = !wantStatic;

      if (!this.active) {
        this._enterStatic();
        return;
      }
      this._leaveStatic();

      const n = this.slides.length;
      this.track.style.width = n * this.vw + "px";
      this.slides.forEach((s) => (s.style.width = this.vw + "px"));
      const travel = (n - 1) * this.vw * this.opts.travel;
      const extra = this.vh * (this.opts.holdStart + this.opts.holdEnd) * 1.4;
      this.rootHeight = this.vh + travel + extra;
      this.root.style.height = this.rootHeight + "px";
      this.top = this.root.getBoundingClientRect().top + window.scrollY;

      // canvas size (DPR capped => cheaper fill)
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.canvas.width = Math.round(this.vw * this.dpr);
      this.canvas.height = Math.round(this.vh * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // colours from CSS variables
      const cs = getComputedStyle(this.root);
      this.cBase = parseHex(cs.getPropertyValue("--rts-thread"), [217, 101, 74]);
      this.cBg = parseHex(cs.getPropertyValue("--rts-bg"), [241, 236, 217]);
      this.cEdge = mix(this.cBase, [60, 20, 10], 0.38);
      this.cHi = mix(this.cBase, [255, 255, 255], 0.6);
      this._colorCache = new Map();

      this._buildRoute();
      this.windows.forEach((w) => (w.box = this._layoutOffset(w.el)));
      this._assignReveals();

      this.scrollY = window.scrollY;
      this._snap = true;
      this._wake();
    }

    _enterStatic() {
      this._stop();
      this.root.style.height = "";
      this.track.style.width = "";
      this.track.style.transform = "";
      this.slides.forEach((s) => { s.style.width = ""; s.style.transform = ""; });
      this.slides.forEach((s) => { s.inert = false; s.removeAttribute("aria-hidden"); });
      this.windows.forEach((w) => { w.el.style.transform = ""; w.el.style.opacity = ""; });
      // simple scroll-in reveal on small screens
      if (!this._sio) {
        this._sio = new IntersectionObserver(
          (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); this._sio.unobserve(e.target); } }),
          { threshold: 0.15 }
        );
        this.items.forEach((it) => this._sio.observe(it.el));
      }
    }
    _leaveStatic() {
      if (this._sio) {
        this._sio.disconnect(); this._sio = null;
        this.items.forEach((it) => { it.on = false; it.el.classList.remove("is-in"); });
      }
    }

    _buildRoute() {
      const n = this.slides.length;
      let route = this.opts.route;
      if (!route) {
        route = n === 2
          ? DEFAULT_ROUTE_2_SLIDES
          : Array.from({ length: n * 5 + 1 }, (_, i) => [
              -0.15 + (i / (n * 5)) * (n + 0.3),
              0.5 + Math.sin(i * 1.3) * 0.32,
              Math.sin(i * 0.9) * 0.5 - 0.3,
            ]);
      }
      const zUnit = this.vh * 0.5;
      const pts = route.map(([x, y, z]) => [x * this.vw, y * this.vh, z * zUnit]);
      const dense = sampleRoute(pts, 26);
      const N = dense.length;
      this.N = N;
      this.X = new Float32Array(N); this.Y = new Float32Array(N);
      this.Z = new Float32Array(N); this.Ls = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        this.X[i] = dense[i][0]; this.Y[i] = dense[i][1]; this.Z[i] = dense[i][2] / zUnit;
        if (i) this.Ls[i] = this.Ls[i - 1] + Math.hypot(
          this.X[i] - this.X[i - 1], this.Y[i] - this.Y[i - 1], (this.Z[i] - this.Z[i - 1]) * zUnit);
      }
      this.totalL = this.Ls[N - 1];
      // projected buffers (+2 for the interpolated tip)
      this.SX = new Float32Array(N + 2); this.SY = new Float32Array(N + 2); this.SS = new Float32Array(N + 2);
    }

    /** when (thread length) should each element appear = the moment the thread first TOUCHES it */
    _assignReveals() {
      const margin = this.vh * 0.09;
      const firstTouch = (b) => {
        let nearest = 0, nd = Infinity;
        for (let i = 0; i < this.N; i++) {
          const dx = Math.max(b.x - this.X[i], 0, this.X[i] - (b.x + b.w));
          const dy = Math.max(b.y - this.Y[i], 0, this.Y[i] - (b.y + b.h));
          const d = Math.hypot(dx, dy);
          if (d < margin) return this.Ls[i];             // thread reached its edge
          if (d < nd) { nd = d; nearest = i; }
        }
        if (nd > this.vh * 0.6) {                        // thread never gets close:
          for (let i = 0; i < this.N; i++)               // appear once the tip moved past it
            if (this.X[i] >= b.x + b.w / 2 - this.vw * 0.15) return this.Ls[i];
          return this.totalL;
        }
        return this.Ls[nearest];
      };
      const lag = this.totalL * this.opts.revealLag;
      const place = (obj, el) => {
        obj.L = Math.min(this.totalL, firstTouch(this._layoutOffset(el)) + lag);
      };
      this.windows.forEach((w) => place(w, w.el));
      this.items.forEach((it) => {
        if (it.el.__winChild) it.L = it.el.__winChild.L;   // children follow their window
        else place(it, it.el);
      });
    }

    /* ---------------- loop control ---------------- */
    _wake() {
      if (this.destroyed || !this.active || !this.visible || this.running) return;
      this.running = true;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this._loop);
    }
    _stop() { this.running = false; cancelAnimationFrame(this.raf); }
    _loop(t) {
      if (this.destroyed || !this.running) return;
      const t0 = performance.now();
      const busy = this._tick(t);
      const dt = performance.now() - t0;
      this.stats.frames++; this.stats.ms += dt; this.stats.max = Math.max(this.stats.max, dt);
      if (busy) this.raf = requestAnimationFrame(this._loop);
      else this.running = false;               // sleep until next scroll / pointer / resize
    }

    _targets() {
      const range = this.rootHeight - this.vh;
      const raw = range > 0 ? clamp((this.scrollY - this.top) / range, 0, 1) : 0;
      const enter = clamp((this.vh - (this.top - this.scrollY)) / this.vh, 0, 1);
      const { threadStart, holdEnd } = this.opts;
      const done = clamp(raw / (1 - holdEnd * 0.6), 0, 1);
      return { raw, drawRaw: enter * threadStart + done * (1 - threadStart) };
    }

    _tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
      this.last = now;
      const { raw, drawRaw } = this._targets();
      const prev = this.p;
      if (this._snap) { this.p = raw; this.draw = drawRaw; this.v = 0; this._snap = false; this._snapWin = true; }
      else {
        this.p = damp(this.p, raw, this.opts.smooth, dt);
        this.draw = damp(this.draw, drawRaw, this.opts.smooth, dt);
        this.v = damp(this.v, (this.p - prev) / dt, 10, dt);
      }
      this.pointer.x = damp(this.pointer.x, this.pointer.tx, 4, dt);
      this.pointer.y = damp(this.pointer.y, this.pointer.ty, 4, dt);
      this.skew = damp(this.skew, clamp(this.v * 14, -this.opts.maxSkew, this.opts.maxSkew), 12, dt);

      const winBusy = this._renderDom(dt);
      this._renderThread();

      return (
        Math.abs(this.p - raw) > 4e-4 ||
        Math.abs(this.draw - drawRaw) > 4e-4 ||
        Math.abs(this.v) > 2e-3 ||
        Math.abs(this.skew) > 0.02 ||
        Math.abs(this.pointer.x - this.pointer.tx) > 3e-3 ||
        Math.abs(this.pointer.y - this.pointer.ty) > 3e-3 ||
        winBusy
      );
    }

    /* ---------------- DOM (transform/opacity only) ---------------- */
    _renderDom(dt) {
      const n = this.slides.length;
      const { holdStart, holdEnd, maxTilt } = this.opts;
      const t = clamp((this.p - holdStart) / (1 - holdStart - holdEnd), 0, 1);
      const s = easeInOut(t);
      const slidePos = s * (n - 1);
      this.slidePos = slidePos;
      this.camX = slidePos * this.vw + this.vw / 2;
      this.track.style.transform = `translate3d(${(-slidePos * this.vw).toFixed(2)}px,0,0)`;

      const sk = (-this.skew).toFixed(3);
      for (let i = 0; i < n; i++) this.slides[i].style.transform = `skewX(${sk}deg)`;

      const drawn = this.totalL * clamp(this.draw, 0, 1);
      const hyst = this.totalL * 0.012;

      this.slides.forEach((slide, index) => {
        const accessible = Math.abs(index - slidePos) < 1;
        slide.inert = !accessible;
        slide.toggleAttribute("aria-hidden", !accessible);
      });

      // text / cards reveal when the tip has passed them
      for (const it of this.items) {
        const on = it.on ? drawn >= it.L - hyst : drawn >= it.L;
        if (on !== it.on) { it.on = on; it.el.classList.toggle("is-in", on); }
      }

      let busy = false;
      for (const w of this.windows) {
        const target = (w.on ? drawn >= w.L - hyst : drawn >= w.L) ? 1 : 0;
        w.on = target === 1;
        w.rv = this._snapWin ? target : damp(w.rv, target, 5, dt);
        if (Math.abs(w.rv - target) > 2e-3) busy = true; else w.rv = target;
        const e = easeOut(clamp(w.rv, 0, 1));

        const d = w.slide - slidePos;
        const a = Math.min(Math.abs(d), 1);
        const near = 1 - a;
        const rotY = clamp(d * -maxTilt, -maxTilt, maxTilt) + this.pointer.x * 3 * near;
        const rotX = this.pointer.y * -2.5 * near + this.skew * 0.2;
        const scale = (1 - 0.1 * a) * lerp(0.9, 1, e);
        const z = -120 * a;
        w.el.style.opacity = e.toFixed(3);
        w.el.style.transform =
          `perspective(1400px) translate3d(${(d * 22).toFixed(1)}px,${((1 - e) * 46).toFixed(1)}px,${z.toFixed(0)}px) ` +
          `rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        if (w.inner) w.inner.style.transform = `translate3d(${(d * -6).toFixed(2)}%,0,0)`;
        if (w.media) w.media.style.transform = `translate3d(${(d * -12).toFixed(2)}%,0,0) scale(${(1 + a * 0.06).toFixed(3)})`;
        const sweep = ((this.p * 2.4 + w.i * 0.37) % 1 + 1) % 1;
        w.sheen.style.transform = `translate3d(${((sweep * 2.6 - 0.8) * w.box.w).toFixed(0)}px,0,0) skewX(-16deg)`;
      }
      this._snapWin = false;
      return busy;
    }

    /* ---------------- 3D thread on canvas ---------------- */
    _color(kind, fade) {
      const key = kind + ((fade * 20) | 0);
      let c = this._colorCache.get(key);
      if (!c) {
        const base = kind === 0 ? this.cEdge : kind === 1 ? this.cBase : this.cHi;
        c = rgb(mix(base, this.cBg, fade));
        this._colorCache.set(key, c);
      }
      return c;
    }

    _renderThread() {
      const ctx = this.ctx, vw = this.vw, vh = this.vh;
      ctx.clearRect(0, 0, vw, vh);
      const N = this.N, X = this.X, Y = this.Y, Z = this.Z, L = this.Ls;
      const drawnL = this.totalL * clamp(this.draw, 0, 1);
      if (drawnL < 2) return;

      // index of last fully drawn sample
      let lo = 0, hi = N - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m] <= drawnL) lo = m; else hi = m - 1; }
      const idx = lo;
      const f = idx < N - 1 ? (drawnL - L[idx]) / (L[idx + 1] - L[idx] || 1) : 0;

      const cx = vw / 2, cy = vh / 2, depth = this.opts.depth;
      const px = this.pointer.x, py = this.pointer.y, camX = this.camX;
      const SX = this.SX, SY = this.SY, SS = this.SS;
      const proj = (i, x, y, z) => {
        const s = 1 / (1 - depth * z);
        SX[i] = cx + (x - camX) * s - px * z * 26;
        SY[i] = cy + (y - cy) * s - py * z * 18;
        SS[i] = s;
      };
      for (let i = 0; i <= idx; i++) proj(i, X[i], Y[i], Z[i]);
      const tipI = idx + 1;
      const j = Math.min(idx + 1, N - 1);
      proj(tipI, lerp(X[idx], X[j], f), lerp(Y[idx], Y[j], f), lerp(Z[idx], Z[j], f));
      const last = tipI;                                  // points 0..last

      const baseW = this.opts.threadWidth || clamp(vh * 0.013, 7, 15);
      const M = 70;
      const vis = (i) => SX[i] > -M && SX[i] < vw + M;

      // group visible runs by quantised width (=> few strokes, crisp joins)
      const gA = [], gB = [], gW = [], gS = [];
      let cur = -1, curQ = -1;
      for (let i = 0; i < last; i++) {
        if (!vis(i) && !vis(i + 1)) { cur = -1; continue; }
        const s = (SS[i] + SS[i + 1]) * 0.5;
        const w = baseW * s;
        const q = Math.round(w / 0.8);
        if (cur === -1 || q !== curQ) {
          gA.push(i); gB.push(i + 1); gW.push(w); gS.push(s);
          cur = gA.length - 1; curQ = q;
        } else gB[cur] = i + 1;
      }
      if (!gA.length) return;

      ctx.lineCap = "round"; ctx.lineJoin = "round";

      // soft contact shadow (one stroke, no alpha overlaps)
      let avgW = 0; for (const w of gW) avgW += w; avgW /= gW.length;
      ctx.beginPath();
      for (let g = 0; g < gA.length; g++) {
        ctx.moveTo(SX[gA[g]] + avgW * 0.35, SY[gA[g]] + avgW * 0.95);
        for (let i = gA[g] + 1; i <= gB[g]; i++) ctx.lineTo(SX[i] + avgW * 0.35, SY[i] + avgW * 0.95);
      }
      ctx.strokeStyle = "rgba(20,45,32,.08)";
      ctx.lineWidth = avgW * 1.5;
      ctx.stroke();

      // 3 opaque passes => rounded "tube" look: edge, body, highlight
      const passes = [[0, 1.0, 0, 0], [1, 0.74, 0, 0], [2, 0.2, -0.17, -0.22]];
      for (const [kind, wk, ox, oy] of passes) {
        for (let g = 0; g < gA.length; g++) {
          const w = gW[g];
          const fade = clamp((1 - gS[g]) * 1.1, 0, 0.3);
          ctx.beginPath();
          ctx.moveTo(SX[gA[g]] + ox * w, SY[gA[g]] + oy * w);
          for (let i = gA[g] + 1; i <= gB[g]; i++) ctx.lineTo(SX[i] + ox * w, SY[i] + oy * w);
          ctx.strokeStyle = this._color(kind, fade);
          ctx.lineWidth = w * wk;
          ctx.stroke();
        }
      }

      // glowing bead at the tip
      if (vis(last)) {
        const r = baseW * SS[last];
        const g = ctx.createRadialGradient(SX[last], SY[last], 0, SX[last], SY[last], r * 3.2);
        g.addColorStop(0, "rgba(255,255,255,.95)");
        g.addColorStop(0.18, rgb(this.cHi));
        g.addColorStop(0.35, rgb(this.cBase));
        g.addColorStop(1, "rgba(217,101,74,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(SX[last], SY[last], r * 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      this._stop();
      window.removeEventListener("scroll", this._onScroll);
      window.removeEventListener("resize", this._measure);
      window.removeEventListener("pointermove", this._onPointer);
      window.removeEventListener("load", this._measure);
      window.removeEventListener("pageshow", this._measure);
      this.reduced.removeEventListener?.("change", this._measure);
      this.io?.disconnect(); this.ro?.disconnect(); this._sio?.disconnect();
      this.canvas.remove();
      this.track.style.width = "";
      this.track.style.transform = "";
      this.slides.forEach((slide) => {
        slide.style.width = "";
        slide.style.transform = "";
        slide.inert = false;
        slide.removeAttribute("aria-hidden");
      });
      this.windows.forEach((window) => {
        window.el.style.transform = "";
        window.el.style.opacity = "";
        if (window.inner) window.inner.style.transform = "";
        if (window.media) window.media.style.transform = "";
        window.sheen.remove();
      });
      this.root.querySelectorAll("[data-rts-split]").forEach((el) => {
        if (el.__rtsOriginalText !== undefined) {
          el.textContent = el.__rtsOriginalText;
          delete el.__rtsOriginalText;
        }
        el.removeAttribute("aria-label");
        delete el.__split;
      });
      this.items.forEach((item) => item.el.classList.remove("is-in"));
      this.root.classList.remove("rts-reveal-on", "is-static");
      this.root.style.height = "";
      delete this.root.__rts;
    }
  }

  window.RheaThreadSlider = RheaThreadSlider;
  const init = () =>
    document.querySelectorAll("[data-rts]:not([data-rts-manual])").forEach((el) => {
      if (!el.__rts) new RheaThreadSlider(el);
    });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
