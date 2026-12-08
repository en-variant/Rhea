'use client';

import { useEffect } from 'react';

const interactiveSelector =
  'a, button, article, [role="button"], [role="tab"], [role="option"], [role="switch"], [data-cursor], [data-interactive-card], [class~="cursor-pointer"], .paper-card, input[type="checkbox"], input[type="radio"], select';
const arrowSelector =
  'svg.lucide-arrow-right, svg.lucide-arrow-up-right, svg.lucide-chevron-right';

interface ArrowClone {
  clone: SVGSVGElement;
  timeout: number | null;
}

export function InteractiveEffects() {
  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const managedTargets = new Set<HTMLElement>();
    const pressedTargets = new Set<HTMLElement>();
    const pendingKeyboardActivation = new Map<HTMLElement, string>();
    const activeArrows = new Set<SVGSVGElement>();
    const clickTimeouts = new Map<HTMLElement, number>();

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
        element.matches('[data-interactive-card]') ||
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
          !element.closest('[data-preview-example], [data-interactive-card="role"]') &&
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

    const setArrowActive = (target: HTMLElement, active: boolean) => {
      target.querySelectorAll<SVGSVGElement>(arrowSelector).forEach((original) => {
        if (active) {
          original.classList.add('rhea-interactive-arrow-origin');
          original.dataset.interactiveArrowActive = 'true';
          activeArrows.add(original);
        } else {
          delete original.dataset.interactiveArrowActive;
          activeArrows.delete(original);
        }
      });
    };

    const syncArrowActive = (target: HTMLElement) => {
      setArrowActive(
        target,
        (target.dataset.interactiveHover === 'true' ||
          target.dataset.interactiveFocus === 'true') &&
          finePointer.matches &&
          !reducedMotion.matches,
      );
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
        target.style.setProperty('--interactive-tilt-x', `${normalizedX * 6}deg`);
        target.style.setProperty('--interactive-tilt-y', `${normalizedY * -6}deg`);
        target.style.setProperty('--interactive-glow-x', `${(normalizedX + 1) * 50}%`);
        target.style.setProperty('--interactive-glow-y', `${(normalizedY + 1) * 50}%`);

        const parallaxElements = [
          ...(target.matches('[data-interactive-parallax]') ? [target] : []),
          ...target.querySelectorAll<HTMLElement>('[data-interactive-parallax]'),
        ];
        parallaxElements.forEach((element, index) => {
          const depth = index % 2 === 0 ? 1 : -1;
          element.style.setProperty('--interactive-parallax-x', `${normalizedX * 4 * depth}px`);
          element.style.setProperty('--interactive-parallax-y', `${normalizedY * 4 * depth}px`);
        });
      });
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

    const markClicked = (event: MouseEvent) => {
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
      });
    };

    const onFocusOut = (event: FocusEvent) => {
      const previous = collectTargets(event.target);
      const next = collectTargets(event.relatedTarget);
      previous
        .filter((target) => !next.includes(target))
        .forEach((target) => {
          delete target.dataset.interactiveFocus;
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

    const onClick = (event: MouseEvent) => markClicked(event);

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
      rippleTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      activeArrows.forEach((original) => {
        delete original.dataset.interactiveArrowActive;
        original.classList.remove('rhea-interactive-arrow-origin');
      });
      activeArrows.clear();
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
