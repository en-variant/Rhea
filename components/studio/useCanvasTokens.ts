'use client';

import { useEffect, type RefObject } from 'react';
import { tokensToCssVars, tokensToDataAttrs } from '@/lib/studio/cssVars';
import { STUDIO_FONT_STACKS } from '@/lib/studio/fontsLoader';
import type { ColorSystem, Tokens } from '@/lib/studio/schema';
import { useDesignStore } from '@/lib/studio/store';

export function applyTokensToElement(
  el: HTMLElement,
  tokens: Tokens,
  colorSystem?: ColorSystem,
): void {
  const vars = tokensToCssVars(tokens, colorSystem);
  vars['--d-font-heading'] = STUDIO_FONT_STACKS[tokens.typography.headingFont];
  vars['--d-font-body'] = STUDIO_FONT_STACKS[tokens.typography.bodyFont];

  for (const [key, value] of Object.entries(vars)) {
    el.style.setProperty(key, value);
  }

  const attrs = tokensToDataAttrs(tokens);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
}

/**
 * Subscribes to the store outside React and imperatively writes --d-* CSS
 * variables and data-* attributes onto rootRef inside one requestAnimationFrame.
 */
export function useCanvasTokens(rootRef: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    let rafId: number | null = null;

    const scheduleApply = (tokens: Tokens, colorSystem?: ColorSystem) => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (rootRef.current) {
          applyTokensToElement(rootRef.current, tokens, colorSystem);
        }
      });
    };

    const initialDoc = useDesignStore.getState().doc;
    if (initialDoc?.tokens && rootRef.current) {
      applyTokensToElement(
        rootRef.current,
        initialDoc.tokens,
        initialDoc.colorSystem,
      );
    }

    const unsubscribe = useDesignStore.subscribe((state, prevState) => {
      const nextTokens = state.doc?.tokens;
      const prevTokens = prevState.doc?.tokens;
      const nextCs = state.doc?.colorSystem;
      const prevCs = prevState.doc?.colorSystem;
      if (
        nextTokens &&
        (nextTokens !== prevTokens || nextCs !== prevCs)
      ) {
        scheduleApply(nextTokens, nextCs);
      }
    });

    return () => {
      unsubscribe();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [rootRef]);
}
