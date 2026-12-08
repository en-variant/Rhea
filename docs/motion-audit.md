# Motion audit

Scope: `app/` and `components/`, searching for infinite repeats, animated vertical keyframes, Tailwind pulse/bounce/float, CSS keyframes, Framer Motion hover/tap, transform hover utilities, nested motion elements, and arrow-like UI labels. Generated files and `node_modules` are excluded.

## Findings and decisions

| File | What it does | Decision |
|---|---|---|
| `components/LandingExperience.tsx` | Repeating ring around the landing footer logo | Remove; it was decorative and competed with the background. |
| `components/stage/OptionContent.tsx` | Repeating dot beside the “Try clicking” hint | Remove the pulse; retain a static hint indicator. |
| `components/anim/LoadingMessage.tsx` | Repeating opacity shimmer while the three loading messages rotate | Remove the shimmer; retain the loading copy and its state updates. |
| `components/anim/Typewriter.tsx` | Pulsing typewriter caret | Remove the pulse; retain the caret while typing. |
| `components/steps/StepDecide.tsx` | Pulsing progress bar shown during AI loading | Remove; the existing status text remains. |
| `app/globals.css` | Branded loader, dialog entrance/exit, ambient paper/leaf backdrop, canvas pulse, and interactive ripple/spring/icon effects | Keep backdrop and state-transition effects; remove/review remaining canvas and global interactive effects during migration. |
| `app/welcome.module.css` | Welcome screen entrance, ambient background drift, edge marks, and hint pulse | Keep ambient background only; remove hint pulse and review entrance effects for reduced-motion behavior. |
| `components/ChooseYourSide.module.css` | Role option pulse and scroll hint nudge | Remove decorative loops/nudges. |
| `components/PageTwoBackdrop.module.css` | Ambient backdrop drift | Keep as that screen’s single ambient background animation. |
| `components/intro/IntroOverlay.module.css` | Intro smoke drift | Keep only if treated as the intro screen background; verify reduced-motion handling. |
| `components/ui/Card.tsx` | Interactive surface border/shadow and up to 2px lift | Keep; only enabled for interactive cards. |
| `components/InteractiveEffects.tsx` | Global arrow cloning, parallax, tilt, press, ripple effects | Remove parallax, tilt, clone/ripple effects; migrate press treatment to Button. |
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
| `hover:scale` / `hover:-translate` | 0 | 1 (the Card interactive treatment) |
| CSS `@keyframes` | 24 | 14 (ambient backgrounds, finite intro, selection, and state transitions remain) |
| App-level arrow-like labels | Not reliably countable by token search because `=>` also appears in source code; visible workflow labels require a DOM-level scan. | Pending |

The workflow action buttons now use the shared Button; Review collapses Missing items to the first three; the global interaction layer no longer adds hover transforms, arrow clones, parallax, tilt, or ripples. E2E coverage checks button labels and SVG count, idle screenshots on Review and Decide, and reduced motion. Stage examples, canvas editor, landing, auth, debug, and read-only brief controls still include raw buttons and need migration. Some existing motion outside the four workflow views also remains, including welcome entrance and interactive role-selection effects.
