'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { CustomWiggle } from 'gsap/CustomWiggle';

const interactiveSelector =
  'a, button, article, [role="button"], [role="tab"], [role="option"], [role="switch"], [data-cursor], [data-interactive-card], [data-magnetic], [data-demo-button], [data-sample-chip], [data-missing-card], [class~="cursor-pointer"], .paper-card, input[type="checkbox"], input[type="radio"], select';
export function InteractiveEffects() {
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    gsap.registerPlugin(CustomEase, CustomWiggle);
    CustomWiggle.create('rheaMagneticSpring', { wiggles: 3, type: 'easeOut' });
    const gsapContext = gsap.context(() => undefined);
    const managedTargets = new Set<HTMLElement>();
    const pressedTargets = new Set<HTMLElement>();
    const pendingKeyboardActivation = new Map<HTMLElement, string>();
    const clickTimeouts = new Map<HTMLElement, number>();
    const rippleLayers = new Set<HTMLElement>();

    const asElement = (target: EventTarget | null): Element | null => {
      if (target instanceof Element) return target;
      return target instanceof Node ? target.parentElement : null;
    };

    const getKind = (element: HTMLElement) => {
      if (
        element.matches('a') &&
        element.closest('nav') &&
        !element.classList.contains('rounded-full')
      ) {
        return 'nav';
      }

      if (
        element.matches('article, [data-interactive-card], .paper-card') ||
        element.dataset.interactiveCard
      ) {
        return 'card';
      }

      return 'button';
    };

    const registerTarget = (element: HTMLElement) => {
      if (!element.dataset.interactiveKind) {
        element.dataset.interactiveKind = getKind(element);
      }
      managedTargets.add(element);
    };

    const collectTargets = (target: EventTarget | null) => {
      const targets: HTMLElement[] = [];
      let element = asElement(target);

      while (element && element !== document.body) {
        if (
          element instanceof HTMLElement &&
          element.matches(interactiveSelector) &&
          !element.hasAttribute('data-interactive-motion-surface') &&
          !element.matches(':disabled') &&
          element.getAttribute('aria-disabled') !== 'true'
        ) {
          registerTarget(element);
          targets.push(element);
        }
        element = element.parentElement;
      }

      return targets;
    };

    const addGsap = (callback: () => void) => {
      gsapContext.add(callback);
    };

    const animateNamedHover = (target: HTMLElement, active: boolean) => {
      if (reducedMotion.matches) return;

      addGsap(() => {
        if (target.matches('[data-magnetic]')) {
          if (active) {
            gsap.to(target, {
              y: -2,
              duration: 0.22,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          } else {
            gsap.timeline()
              .to(target, {
                x: 0,
                y: 0,
                duration: 0.22,
                ease: 'power2.out',
                overwrite: 'auto',
              })
              .to(target, {
                x: -1.5,
                y: -1,
                duration: 0.38,
                ease: 'rheaMagneticSpring',
                overwrite: 'auto',
              });
          }
          const underline = target.querySelector<HTMLElement>('[data-pencil-underline]');
          if (underline) {
            gsap.to(underline, {
              scaleX: active ? 1 : 0,
              duration: 0.3,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          }
        }

        if (target.matches('[data-demo-button]')) {
          gsap.to(target, {
            y: active ? -2 : 0,
            rotation: active ? 1 : 0,
            duration: active ? 0.25 : 0.55,
            ease: active ? 'power2.out' : 'elastic.out(1, 0.35)',
            overwrite: 'auto',
          });
          const paperclip = target.querySelector<HTMLElement>('[data-paperclip]');
          if (paperclip) {
            gsap.to(paperclip, {
              rotation: active ? 24 : 0,
              duration: active ? 0.25 : 0.7,
              ease: active ? 'power2.out' : 'elastic.out(1, 0.3)',
              transformOrigin: '20% 85%',
              overwrite: 'auto',
            });
          }
        }

        if (target.matches('[data-sample-chip]')) {
          gsap.to(target, {
            y: active ? -4 : 0,
            rotation: 0,
            duration: active ? 0.2 : 0.3,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        }

        if (target.matches('[data-project-option]')) {
          const selected = target.getAttribute('aria-checked') === 'true';
          gsap.to(target, {
            backgroundColor: active && !selected
              ? 'rgba(255, 111, 89, 0.15)'
              : 'transparent',
            duration: 0.15,
            ease: 'power1.out',
            overwrite: 'auto',
          });
        }

        if (target.matches('[data-missing-card]')) {
          gsap.to(target, {
            opacity: active ? 1 : 0.75,
            backgroundColor: active ? '#fffdf6' : 'rgba(255, 253, 246, 0.85)',
            duration: 0.3,
            ease: 'power2.out',
            overwrite: 'auto',
          });
          const outline = target.querySelector<HTMLElement>('[data-missing-outline]');
          if (outline) {
            gsap.to(outline, {
              clipPath: active ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
              duration: 0.48,
              ease: 'power2.inOut',
              overwrite: 'auto',
            });
          }
        }

        if (target.matches('[data-interactive-tilt]')) {
          const surface = target.querySelector<HTMLElement>('[data-interactive-surface]');
          if (surface) {
            gsap.to(surface, {
              rotationX: 0,
              rotationY: 0,
              duration: active ? 0.2 : 0.6,
              ease: active ? 'power2.out' : 'elastic.out(1, 0.4)',
              overwrite: 'auto',
            });
          }
        }
      });
    };

    const setHover = (target: HTMLElement, active: boolean) => {
      if (active) {
        target.dataset.interactiveHover = 'true';
      } else {
        delete target.dataset.interactiveHover;
        target.style.removeProperty('--interactive-tilt-x');
        target.style.removeProperty('--interactive-tilt-y');
        target.style.removeProperty('--interactive-glow-x');
        target.style.removeProperty('--interactive-glow-y');
        target.style.removeProperty('--interactive-parallax-x');
        target.style.removeProperty('--interactive-parallax-y');
        target.querySelectorAll<HTMLElement>('[data-interactive-parallax]').forEach((element) => {
          element.style.removeProperty('--interactive-parallax-x');
          element.style.removeProperty('--interactive-parallax-y');
        });
      }
      animateNamedHover(target, active);
    };

    const transitionHover = (from: EventTarget | null, to: EventTarget | null) => {
      const previous = collectTargets(from);
      const next = collectTargets(to);

      previous
        .filter((target) => !next.includes(target))
        .forEach((target) => setHover(target, false));
      next
        .filter((target) => !previous.includes(target))
        .forEach((target) => setHover(target, true));
    };

    const updateTilt = (event: PointerEvent) => {
      if (
        !finePointer.matches ||
        reducedMotion.matches ||
        event.pointerType === 'touch'
      ) {
        return;
      }

      const targets = collectTargets(event.target);
      targets.forEach((target) => {
        if (!target.hasAttribute('data-interactive-tilt')) return;
        const bounds = target.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        const normalizedX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2));
        const normalizedY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2));
        target.style.setProperty('--interactive-glow-x', `${(normalizedX + 1) * 50}%`);
        target.style.setProperty('--interactive-glow-y', `${(normalizedY + 1) * 50}%`);

        const surface = target.querySelector<HTMLElement>('[data-interactive-surface]');
        if (surface && !reducedMotion.matches) {
          addGsap(() => gsap.to(surface, {
            rotationX: normalizedY * -6,
            rotationY: normalizedX * 6,
            transformPerspective: 1000,
            duration: 0.3,
            ease: 'power2.out',
            overwrite: 'auto',
          }));
        }
      });

      const magnetic = asElement(event.target)?.closest('[data-magnetic]');
      if (magnetic instanceof HTMLElement && !magnetic.matches(':disabled') && !reducedMotion.matches) {
        const bounds = magnetic.getBoundingClientRect();
        const x = Math.max(-8, Math.min(8, (event.clientX - bounds.left - bounds.width / 2) * 0.12));
        const y = Math.max(-6, Math.min(6, (event.clientY - bounds.top - bounds.height / 2) * 0.12));
        addGsap(() => gsap.to(magnetic, {
          x,
          y,
          duration: 0.25,
          ease: 'power2.out',
          overwrite: 'auto',
        }));
      }
    };

    const setPressed = (target: HTMLElement, pressed: boolean) => {
      if (pressed) {
        target.dataset.interactivePressed = 'true';
        pressedTargets.add(target);
      } else {
        delete target.dataset.interactivePressed;
        pressedTargets.delete(target);
      }
    };

    const resetAll = () => {
      managedTargets.forEach((target) => {
        delete target.dataset.interactiveFocus;
        setHover(target, false);
        setPressed(target, false);
      });
      pendingKeyboardActivation.clear();
    };

    const addRipple = (event: MouseEvent) => {
      const target = collectTargets(event.target)[0];
      if (!target) return;

      target.dataset.interactiveClicked = 'true';
      const previousClickTimeout = clickTimeouts.get(target);
      if (previousClickTimeout !== undefined) window.clearTimeout(previousClickTimeout);
      clickTimeouts.set(
        target,
        window.setTimeout(() => {
          delete target.dataset.interactiveClicked;
          clickTimeouts.delete(target);
        }, 480),
      );

      if (reducedMotion.matches) return;

      const bounds = target.getBoundingClientRect();
      const layer = document.createElement('span');
      const ripple = document.createElement('span');
      layer.className = 'rhea-interactive-ripple-layer';
      layer.setAttribute('aria-hidden', 'true');
      layer.style.left = `${bounds.left}px`;
      layer.style.top = `${bounds.top}px`;
      layer.style.width = `${bounds.width}px`;
      layer.style.height = `${bounds.height}px`;
      layer.style.borderRadius = getComputedStyle(target).borderRadius;
      ripple.className = 'rhea-interactive-ripple';

      const hasPointerPosition = event.detail > 0;
      ripple.style.left = `${hasPointerPosition ? event.clientX - bounds.left : bounds.width / 2}px`;
      ripple.style.top = `${hasPointerPosition ? event.clientY - bounds.top : bounds.height / 2}px`;
      layer.append(ripple);
      document.body.append(layer);
      rippleLayers.add(layer);
      addGsap(() => {
        gsap.fromTo(
          ripple,
          { scale: 0, opacity: 0.42 },
          {
            scale: 18,
            opacity: 0,
            duration: 0.55,
            ease: 'power2.out',
            onComplete: () => {
              layer.remove();
              rippleLayers.delete(layer);
            },
          },
        );
      });
    };

    const onPointerOver = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      transitionHover(event.relatedTarget, event.target);
    };

    const onPointerOut = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      transitionHover(event.target, event.relatedTarget);
    };

    const onPointerMove = (event: PointerEvent) => updateTilt(event);

    const onPointerDown = (event: PointerEvent) => {
      const target = collectTargets(event.target)[0];
      if (target) setPressed(target, true);
    };

    const onPointerUp = () => {
      [...pressedTargets].forEach((target) => setPressed(target, false));
    };
    const onPointerCancel = () => resetAll();

    const onFocusIn = (event: FocusEvent) => {
      collectTargets(event.target).forEach((target) => {
        target.dataset.interactiveFocus = 'true';
        animateNamedHover(target, true);
      });
    };

    const onFocusOut = (event: FocusEvent) => {
      const previous = collectTargets(event.target);
      const next = collectTargets(event.relatedTarget);
      previous
        .filter((target) => !next.includes(target))
        .forEach((target) => {
          delete target.dataset.interactiveFocus;
          animateNamedHover(target, false);
        });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      const target = collectTargets(event.target)[0];
      if (!target) return;
      setPressed(target, true);

      const needsKeyboardActivation =
        event.key === ' ' && target.matches('a') ||
        target.getAttribute('role') === 'button' && !target.matches('button');
      if (needsKeyboardActivation) {
        event.preventDefault();
        pendingKeyboardActivation.set(target, event.key);
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const target = collectTargets(event.target)[0];
      if (!target) return;
      setPressed(target, false);

      if (pendingKeyboardActivation.get(target) === event.key) {
        event.preventDefault();
        pendingKeyboardActivation.delete(target);
        target.click();
      }
    };

    const onClick = (event: MouseEvent) => addRipple(event);

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('click', onClick);
    window.addEventListener('blur', resetAll);
    window.addEventListener('rhea:interactive-reset', resetAll);

    return () => {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerCancel);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('click', onClick);
      window.removeEventListener('blur', resetAll);
      window.removeEventListener('rhea:interactive-reset', resetAll);
      clickTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      gsapContext.revert();
      rippleLayers.forEach((layer) => layer.remove());
      pressedTargets.forEach((target) => delete target.dataset.interactivePressed);
      managedTargets.forEach((target) => {
        delete target.dataset.interactiveKind;
        delete target.dataset.interactiveHover;
        delete target.dataset.interactiveFocus;
        delete target.dataset.interactiveClicked;
        target.style.removeProperty('--interactive-tilt-x');
        target.style.removeProperty('--interactive-tilt-y');
        target.style.removeProperty('--interactive-glow-x');
        target.style.removeProperty('--interactive-glow-y');
        target.style.removeProperty('--interactive-parallax-x');
        target.style.removeProperty('--interactive-parallax-y');
      });
    };
  }, []);

  return null;
}
