# UI, Design System & Animation Rules — Rhea

## 1. Visual Direction & Theme

- **Aesthetic:** Editorial notebook / paper theme. Warm, earthy, tactile but clean. Surfaces feel like cream paper with subtle grain; brand feels like a shared project notebook, not a generic SaaS dashboard.
- **Color Palette (use CSS variables / Tailwind tokens, never raw hex in components):**
  - Background / Surface: `--color-cream` `#F7F1E3` / `bg-cream`
  - Card / Elevated Surface: `--color-creamSoft` `#EFE6D0` / `bg-creamSoft` or `paper-card` class
  - Primary Accent: `--color-coral` `#FF6F59` / `text-coral` / `bg-coral`
  - Primary Dark (headings, body): `--color-forestDeep` `#14352A` / `text-forestDeep`
  - Secondary Dark (borders, muted text): `--color-forest` `#1F4D3A` / `border-forest` / `text-forestDeep/75`
  - Border / Divider: `border-forest/15`, `border-forest/25`, `border-forest/35` (1px-ish, low opacity)
  - Accent Gold: `--color-gold` `#D9A441` / `bg-gold/20`, `text-gold`
  - Coral Ink (dark coral for text): `--color-coralInk` `#B43B29`
  - Selection: `bg-coral/25` `text-forestDeep`
- **Never use raw hex literals in components.** Reference `var(--color-*)` or Tailwind arbitrary values like `bg-[var(--color-cream)]`, `border-[#1F4D3A]/15` only when wrapping an existing CSS variable.

## 2. Typography & Spacing

- **Fonts (loaded via `next/font/google` in `app/layout.tsx`):**
  - Headings / Display: `Fraunces` → `--font-display` (serif, `font-display`)
  - Body: `DM Sans` → `--font-sans` (sans-serif, `font-sans`)
  - Mono / data labels: `JetBrains Mono` → `--font-mono` (monospace, `font-mono`)
  - Handwritten accents / notes: `Caveat` → `--font-hand`, `Kalam` → `--font-note` (cursive, `font-hand` / `font-note`)
- **Spacing scale:** 8px / 4px grid. Use Tailwind `gap-2`, `gap-4`, `gap-6`, `p-6`, `px-4`, `py-3`, `mb-5`, `mt-2`, etc. Avoid arbitrary pixel values.
- **Containers:**
  - `.site-container`: `max-width: 1200px`, `margin-inline: auto`, `padding-inline: clamp(20px, 5vw, 64px)`
  - `.landing-section`: `padding-block: clamp(5rem, 12vw, 10rem)`
- **Hierarchy:** Page title (`font-display text-3xl font-semibold text-forestDeep sm:text-4xl`), section headers (`font-display text-lg font-semibold`), metadata/captions (`font-mono text-[11px] uppercase tracking-[0.16em]`), handwritten accents (`font-hand text-2xl text-coral`).
- **Generous whitespace:** Avoid cramped cards. Cards use `rounded-2xl p-6` minimum. Keep section breathing room via `landing-section` padding.

## 3. Component & Layout Standards

- **Framework:** React 19 + Next.js 16 (App Router) + Tailwind CSS 4 + framer-motion 15 + lucide-react + Three.js 0.187.
- **Responsiveness:** Mobile-first (`sm:`, `md:`, `lg:`, `2xl:`). No horizontal overflow on mobile (`overflow-x: clip` on `html`/`body`). Use `clamp()` for fluid typography and padding rather than excessive media queries.
- **States:** Every interactive view must include:
  - Loading skeletons / status text (see `copy.ts` `LOADING_LINES`)
  - Empty states (see `copy.ts` `EMPTY_STATES`)
  - Clean error states (see `copy.ts` `ERROR_STATES`, `SUCCESS_TOASTS`)
- **Reuse:** Check `src/components/ui/`, `src/components/anim/`, and existing feature folders before creating new components. Prefer extending `SemanticActionButton`, `Card`, or `Button` from `AuthPrimitives` over one-off styles.
- **Z-index discipline:** Avoid near-max z-index values (e.g., `2147483646`). Use a documented scale instead to prevent stacking-context collisions with modals and browser UI.
- **Focus styles:** `focus-visible:outline-2 focus-visible:outline-offset-2/4 focus-visible:outline-forest` (or `outline-cream` on cream backgrounds).

## 4. Animation & Motion Guidelines

- **Libraries:** framer-motion (`motion`, `AnimatePresence`, `useReducedMotion`, `useSpring`), custom framework-free engine in `lib/rhea-motion.js` (`rocket`, `flipSwap`, `typeInto`, `backspaceOut`, `morph`, `commit`), Three.js (`three`) for WebGL backdrops and transitions.
- **Performance:** Only animate GPU-composited properties (`transform`, `opacity`). Never animate `width`, `height`, `top`, or `left` directly. Use `will-change` sparingly and remove it after animation completes.
- **Easing:** The project standard easing is `cubic-bezier(0.22, 1, 0.36, 1)`. Use `EASE_POWER3_OUT` `[0.33, 1, 0.68, 1]` for landing reveals.
- **Timing:**
  - Micro-interactions (hover, press, focus): `150ms–200ms`, `cubic-bezier(0.22, 1, 0.36, 1)`
  - Interactive card/button transitions: `400ms cubic-bezier(0.22, 1, 0.36, 1)` for color, shadow, border, transform
  - Page / panel entrances: `300ms–450ms` fade + translateY (`8px–16px`), staggered `40ms–60ms` for lists (see `getLandingRevealProps`)
  - Spring physics (menus, toggles): `stiffness: 380–460`, `damping: 18–30`, `mass: 0.72`
  - Avoid bouncy/infinite loops unless explicitly requested (footer logo pulse is an existing exception).
- **Reduced motion:** Always respect `@media (prefers-reduced-motion: reduce)` / `useReducedMotion()`. When active: zero durations, no transforms, no parallax/tilt, static backgrounds, instant dialog opens. Every Three.js canvas and framer-motion loop must pause or fallback.
- **Interactive hover system:** Use `data-interactive-kind`, `data-interactive-hover`, `data-interactive-focus`, `data-interactive-tilt`, `data-interactive-parallax`, `data-interactive-decoration` attributes. The `InteractiveEffects` component drives tilt, glow, parallax, and ripple from these attributes — do not bypass it with ad-hoc hover styles.
- **Scroll-driven motion:** Use `useSmoothedScrollProgress` (`lib/scroll.ts`) for scroll-synchronized reveals (lerp-smoothed `delta * 0.08`), gated by `IntersectionObserver` and `document.hidden`.
- **Page transitions:** Use `TransitionProvider` + `RadialTunnel` for the workspace entry tunnel. Always include a non-WebGL fallback and a 3s safety timeout.

## 5. How to Feed Visual Designs into Cline

1. **Read the rules first:** Start in Plan Mode and reference `@.clinerules/ui-design-animation.md` before proposing any component.
2. **Attach screenshots / mockups:** Use the + button in Cline's chat or drag in Figma exports/reference images. Tell Cline to match the spacing, hierarchy, and colors from this file and the attached visual.
3. **Inspect existing code:** Reference `@src/components/ui/`, `@src/components/anim/`, `@app/globals.css`, and `@lib/copy.ts` so Cline reuses tokens and copy voice instead of inventing new ones.
4. **Browser verification:** Ask Cline to launch `next dev` and inspect rendered output for layout shifts, overflow, contrast, and reduced-motion behavior before considering a task complete.