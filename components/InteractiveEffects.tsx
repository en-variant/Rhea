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
    const arrowClones = new Map<SVGSVGElement, ArrowClone>();
    const clickTimeouts = new Map<HTMLElement, number>();
    const rippleTimeouts = new Set<number>();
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

    const updateArrowPosition = (original: SVGSVGElement, clone: SVGSVGElement) => {
      const bounds = original.getBoundingClientRect();
      clone.style.left = `${bounds.left}px`;
      clone.style.top = `${bounds.top}px`;
      clone.style.width = `${bounds.width}px`;
      clone.style.height = `${bounds.height}px`;
      clone.style.color = getComputedStyle(original).color;
    };

    let arrowPositionFrame = 0;
    const syncArrowPositions = () => {
      if (arrowPositionFrame) return;
      arrowPositionFrame = window.requestAnimationFrame(() => {
        arrowPositionFrame = 0;
        arrowClones.forEach(({ clone }, original) => {
          if (original.isConnected) updateArrowPosition(original, clone);
        });
      });
    };

    const setArrowActive = (target: HTMLElement, active: boolean) => {
      target.querySelectorAll<SVGSVGElement>(arrowSelector).forEach((original) => {
        let record = arrowClones.get(original);

        if (active) {
          original.dataset.interactiveArrowActive = 'true';
          if (target.closest('[data-interactive-card="role"]')) {
            if (record) {
              if (record.timeout !== null) window.clearTimeout(record.timeout);
              record.clone.remove();
              arrowClones.delete(original);
            }
            return;
          }
          if (!record) {
            const clone = original.cloneNode(true) as SVGSVGElement;
            clone.classList.add('rhea-interactive-arrow-clone');
            clone.setAttribute('aria-hidden', 'true');
            clone.setAttribute('focusable', 'false');
            clone.removeAttribute('id');
            (original.closest('dialog') ?? document.body).append(clone);
            record = { clone, timeout: null };
            arrowClones.set(original, record);
          }
          if (record.timeout !== null) {
            window.clearTimeout(record.timeout);
            record.timeout = null;
          }
          updateArrowPosition(original, record.clone);
          record.clone.classList.add('is-visible');
          return;
        }

        delete original.dataset.interactiveArrowActive;
        if (!record || record.timeout !== null) return;
        record.clone.classList.remove('is-visible');
        record.timeout = window.setTimeout(() => {
          record?.clone.remove();
          arrowClones.delete(original);
        }, 420);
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
      syncArrowActive(target);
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

      syncArrowPositions();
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
      window.requestAnimationFrame(() => ripple.classList.add('is-active'));

      const timeout = window.setTimeout(() => {
        layer.remove();
        rippleLayers.delete(layer);
        rippleTimeouts.delete(timeout);
      }, 560);
      rippleTimeouts.add(timeout);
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
        syncArrowActive(target);
      });
    };

    const onFocusOut = (event: FocusEvent) => {
      const previous = collectTargets(event.target);
      const next = collectTargets(event.relatedTarget);
      previous
        .filter((target) => !next.includes(target))
        .forEach((target) => {
          delete target.dataset.interactiveFocus;
          syncArrowActive(target);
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
    window.addEventListener('scroll', syncArrowPositions, true);
    window.addEventListener('resize', syncArrowPositions);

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
      window.removeEventListener('scroll', syncArrowPositions, true);
      window.removeEventListener('resize', syncArrowPositions);
      if (arrowPositionFrame) window.cancelAnimationFrame(arrowPositionFrame);

      clickTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      rippleTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      arrowClones.forEach(({ clone, timeout }, original) => {
        if (timeout !== null) window.clearTimeout(timeout);
        clone.remove();
        delete original.dataset.interactiveArrowActive;
        original.classList.remove('rhea-interactive-arrow-origin');
      });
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
