'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { RheaIllusionLoader } from '@/components/RheaIllusionLoader';

export type LoadingVariant = 'fullscreen' | 'inline';

interface LoadingEntry {
  id: number;
  variant: LoadingVariant;
  messages: string[];
  minHoldMs: number;
  startedAt: number;
}

interface LoadingSnapshot {
  isLoading: boolean;
  isFullscreenLoading: boolean;
  isInlineLoading: boolean;
  messages: string[];
  minHoldMs: number;
}

interface LoadingContextValue extends LoadingSnapshot {
  startLoading: (
    messages?: string[],
    minHoldMs?: number,
    variant?: LoadingVariant,
  ) => void;
  stopLoading: (variant?: LoadingVariant) => void;
  withLoader: <T>(
    task: Promise<T> | (() => Promise<T>),
    messages?: string[],
    minHoldMs?: number,
    variant?: LoadingVariant,
  ) => Promise<T>;
}

const DEFAULT_MESSAGES = [
  'Preparing drafting table',
  'Balancing geometry',
  'Setting typography',
  'Almost ready',
];

const LoadingContext = createContext<LoadingContextValue | null>(null);

export function LoadingProvider({
  children,
  initialBootMs = 0,
}: {
  children: ReactNode;
  initialBootMs?: number;
}) {
  const bootEntry: LoadingEntry[] = initialBootMs > 0
    ? [{
        id: 0,
        variant: 'fullscreen',
        messages: DEFAULT_MESSAGES,
        minHoldMs: initialBootMs,
        startedAt: 0,
      }]
    : [];
  const entriesRef = useRef<LoadingEntry[]>(bootEntry);
  const releaseTimersRef = useRef(new Map<number, number>());
  const nextIdRef = useRef(initialBootMs > 0 ? 1 : 0);
  const loaderKeyRef = useRef(0);
  const [visible, setVisible] = useState(initialBootMs > 0);
  const [loaderKey, setLoaderKey] = useState(0);
  const [snapshot, setSnapshot] = useState<LoadingSnapshot>(() => ({
    isLoading: initialBootMs > 0,
    isFullscreenLoading: initialBootMs > 0,
    isInlineLoading: false,
    messages: DEFAULT_MESSAGES,
    minHoldMs: initialBootMs,
  }));

  const removeEntry = useCallback((id: number) => {
    const entries = entriesRef.current;
    const index = entries.findIndex((entry) => entry.id === id);
    if (index < 0) return;
    const timer = releaseTimersRef.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    releaseTimersRef.current.delete(id);
    const [released] = entries.splice(index, 1);
    const fullEntries = entries.filter((entry) => entry.variant === 'fullscreen');
    const inlineEntries = entries.filter((entry) => entry.variant === 'inline');
    const currentFullEntry = fullEntries[fullEntries.length - 1];

    setSnapshot((current) => ({
      isLoading: entries.length > 0,
      isFullscreenLoading: fullEntries.length > 0,
      isInlineLoading: inlineEntries.length > 0,
      messages: currentFullEntry?.messages ?? current.messages,
      minHoldMs: currentFullEntry
        ? Math.max(...fullEntries.map((entry) => entry.minHoldMs))
        : released.variant === 'fullscreen'
          ? released.minHoldMs
          : current.minHoldMs,
    }));
  }, []);

  const releaseEntry = useCallback((id: number) => {
    const entry = entriesRef.current.find((item) => item.id === id);
    if (!entry) return;
    const remainingHoldMs = entry.minHoldMs - (performance.now() - entry.startedAt);
    if (remainingHoldMs <= 0) {
      removeEntry(id);
      return;
    }
    if (releaseTimersRef.current.has(id)) return;
    const timer = window.setTimeout(() => {
      releaseTimersRef.current.delete(id);
      removeEntry(id);
    }, remainingHoldMs);
    releaseTimersRef.current.set(id, timer);
  }, [removeEntry]);

  const beginLoading = useCallback((
    messages: string[] = DEFAULT_MESSAGES,
    minHoldMs = 550,
    variant: LoadingVariant = 'fullscreen',
  ) => {
    const entries = entriesRef.current;
    const hadFullscreenEntry = entries.some((entry) => entry.variant === 'fullscreen');
    const id = nextIdRef.current++;
    entries.push({
      id,
      variant,
      messages: messages.length > 1 ? messages : DEFAULT_MESSAGES,
      minHoldMs: Math.max(0, minHoldMs),
      startedAt: performance.now(),
    });

    if (variant === 'fullscreen' && !hadFullscreenEntry) {
      const nextKey = loaderKeyRef.current + 1;
      loaderKeyRef.current = nextKey;
      setVisible(true);
      setLoaderKey(nextKey);
    }

    const fullEntries = entries.filter((entry) => entry.variant === 'fullscreen');
    const inlineEntries = entries.filter((entry) => entry.variant === 'inline');
    setSnapshot((current) => ({
      isLoading: true,
      isFullscreenLoading: fullEntries.length > 0,
      isInlineLoading: inlineEntries.length > 0,
      messages: fullEntries[fullEntries.length - 1]?.messages ?? current.messages,
      minHoldMs: fullEntries.length > 0
        ? Math.max(...fullEntries.map((entry) => entry.minHoldMs))
        : current.minHoldMs,
    }));

    return id;
  }, []);

  const startLoading = useCallback((
    messages?: string[],
    minHoldMs?: number,
    variant?: LoadingVariant,
  ) => {
    beginLoading(messages, minHoldMs, variant);
  }, [beginLoading]);

  const stopLoading = useCallback((variant?: LoadingVariant) => {
    const entries = entriesRef.current;
    const index = variant
      ? entries.map((entry) => entry.variant).lastIndexOf(variant)
      : entries.length - 1;
    if (index < 0) return;
    releaseEntry(entries[index].id);
  }, [releaseEntry]);

  const withLoader = useCallback(async <T,>(
    task: Promise<T> | (() => Promise<T>),
    messages?: string[],
    minHoldMs = 550,
    variant: LoadingVariant = 'fullscreen',
  ): Promise<T> => {
    const startedAt = performance.now();
    const minimumDuration = Math.max(0, minHoldMs);
    const id = beginLoading(messages, minHoldMs, variant);
    try {
      return await (typeof task === 'function' ? task() : task);
    } finally {
      const remainingHoldMs = minimumDuration - (performance.now() - startedAt);
      if (remainingHoldMs > 0) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, remainingHoldMs);
        });
      }
      releaseEntry(id);
    }
  }, [beginLoading, releaseEntry]);

  useEffect(() => {
    if (initialBootMs <= 0) return;
    const bootEntry = entriesRef.current.find((entry) => entry.id === 0);
    if (bootEntry) bootEntry.startedAt = performance.now();
    const timer = window.setTimeout(() => releaseEntry(0), initialBootMs);
    return () => window.clearTimeout(timer);
  }, [initialBootMs, releaseEntry]);

  useEffect(() => () => {
    releaseTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    releaseTimersRef.current.clear();
  }, []);

  const handleLoaderFinished = useCallback((key: number) => {
    if (key !== loaderKeyRef.current) return;
    setVisible(false);
  }, []);

  return (
    <LoadingContext.Provider
      value={{
        ...snapshot,
        startLoading,
        stopLoading,
        withLoader,
      }}
    >
      {children}
      {visible && (
        <RheaIllusionLoader
          key={loaderKey}
          variant="fullscreen"
          isReady={!snapshot.isFullscreenLoading}
          minDurationMs={snapshot.minHoldMs}
          messages={snapshot.messages}
          onFinished={() => handleLoaderFinished(loaderKey)}
        />
      )}
    </LoadingContext.Provider>
  );
}

export function useLoading(): LoadingContextValue {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used inside <LoadingProvider>.');
  }
  return context;
}
