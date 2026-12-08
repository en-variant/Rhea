# Motion audit

Scope: `app/` and `components/`, searching for infinite repeats, animated vertical keyframes, Tailwind pulse/bounce/float, CSS keyframes, Framer Motion hover/tap, transform hover utilities, nested motion elements, and arrow-like UI labels. Generated files and `node_modules` are excluded.

## Findings and decisions

| File | What it does | Decision |
|---|---|---|
| `components/LandingExperience.tsx` | Repeating ring around the landing footer logo | Remove; it was decorative and competed with the background. |
| `components/stage/OptionContent.tsx` | Repeating dot beside the “Try clicking” hint | Remove the pulse; retain a static hint indicator. |
| `components/anim/LoadingMessage.tsx` | Repeating opacity shimmer and rotating loading copy | Replace with one static loading message. |
| `components/anim/Typewriter.tsx` | Pulsing typewriter caret | Remove the pulse; retain the caret while typing. |
| `components/steps/StepDecide.tsx` | Pulsing progress bar shown during AI loading | Remove; the existing status text remains. |
| `app/globals.css` | Branded loader, dialog entrance/exit, and ambient paper/leaf backdrop | Keep the backdrop and state transitions; remove the loader loop, canvas shadow pulse, and global interactive effects. |
| `app/welcome.module.css` | Welcome screen entrance, ambient background drift, edge marks, and hint pulse | Keep the ambient background; remove entrance, edge mark drift, and hint pulse. |
| `components/ChooseYourSide.module.css` | Role option pulse and scroll hint nudge | Remove decorative loops/nudges. |
| `components/PageTwoBackdrop.module.css` | Ambient backdrop drift | Keep as that screen’s single ambient background animation. |
| `components/intro/IntroOverlay.module.css` | Intro smoke drift | Keep only if treated as the intro screen background; verify reduced-motion handling. |
| `components/ui/Card.tsx` | Interactive surface border/shadow and up to 2px lift | Keep; only enabled for interactive cards. |
| `components/InteractiveEffects.tsx` | Global arrow cloning, parallax, tilt, press, ripple effects | Removed the global pointer layer; Button owns press feedback. |
| `components/anim/DevFPSCounter.tsx` | Continuously updating frame-rate counter in the stage | Remove; it changed pixels while idle and was diagnostic-only. |
| `components/steps/StepPaste.tsx`, `StepReview.tsx`, `StepDecide.tsx`, `StepBrief.tsx` | Workflow actions and option controls | Migrate raw buttons to shared Button and limit filled action to one per view. |
| `components/stage/OptionStage.tsx`, `components/canvas/SlideOverEditor.tsx` | Stage and editor controls/transitions | Keep only action-linked slide/zoom motion; migrate controls to shared primitives. |

## Counts

Counts are literal search matches (one matching line is one occurrence), excluding the dedicated `components/background/` directory.

| Pattern family | Before | After initial cleanup |
|---|---:|---:|
| `repeat: Infinity` | 3 | 0 |
| `animate-pulse` | 2 | 0 |
| `animate-bounce` / `animate-float` | 0 | 0 |
| `whileHover` / `whileTap` | 0 | 0 |
| `hover:scale` / `hover:-translate` | 0 | 0 |
| CSS `@keyframes` | 24 | 15 (ambient backgrounds, finite intro, selection, and state transitions remain) |
| Visible arrow-like workflow labels | Not reliably countable by token search because `=>` also appears in source code. The Playwright DOM scan found none on the five requested workflow views. | 0 |

The workflow action buttons use the shared Button; Review initially shows three Missing items; the global interaction layer and frame-rate counter are removed. Playwright checks icon count and text on Paste, Review, Decide with stage open, Brief, and the read-only brief; it also compares idle screenshots on Review and Decide and checks reduced motion. All app UI buttons outside the isolated stage demo examples use the shared Button. The two remaining role=button controls are custom text/card interactions. Finite motion outside the documented workflow interactions remains limited to background and stage presentation effects; reduced-motion checks cover the workflow and stage zoom.
