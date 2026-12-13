'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { Tokens } from '@/lib/studio/schema';
import { useDesignStore, type ActionResult, type TokenGroup } from '@/lib/studio/store';
import { applyTokensToElement } from './useCanvasTokens';

const TEXT_COMMIT_DEBOUNCE_MS = 150;

export function useTokenControl() {
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const previewGroup = useCallback(
    <K extends TokenGroup>(group: K, value: Tokens[K]) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const current = useDesignStore.getState().doc?.tokens;
        if (!current) return;
        const root = document.querySelector<HTMLElement>('[data-testid="canvas-root"]');
        if (!root) return;
        applyTokensToElement(root, { ...current, [group]: value });
      });
    },
    [],
  );

  const commitGroup = useCallback(
    <K extends TokenGroup>(
      group: K,
      value: Tokens[K],
      coalesceKey?: string,
    ): ActionResult => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return useDesignStore.getState().setTokenGroup(group, value, coalesceKey);
    },
    [],
  );

  const scheduleCommit = useCallback(
    <K extends TokenGroup>(
      group: K,
      value: Tokens[K],
      coalesceKey?: string,
    ) => {
      previewGroup(group, value);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        useDesignStore.getState().setTokenGroup(group, value, coalesceKey);
      }, TEXT_COMMIT_DEBOUNCE_MS);
    },
    [previewGroup],
  );

  return {
    previewGroup,
    commitGroup,
    scheduleCommit,
  };
}
