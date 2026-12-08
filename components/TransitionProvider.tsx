'use client';

import dynamic from 'next/dynamic';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';

const RadialTunnel = dynamic(() => import('@/components/RadialTunnel'), {
  ssr: false,
});

const WorkspaceTransitionContext = createContext<(() => void) | null>(null);
const WorkspaceTransitionActiveContext = createContext(false);

export function useWorkspaceTransition(): () => void {
  const startTransition = useContext(WorkspaceTransitionContext);
  if (!startTransition) {
    throw new Error(
      'useWorkspaceTransition must be used inside TransitionProvider.',
    );
  }
  return startTransition;
}

export function useWorkspaceTransitionActive(): boolean {
  return useContext(WorkspaceTransitionActiveContext);
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);

  useEffect(() => {
    router.prefetch('/workspace');
  }, [router]);
  const activeRef = useRef(false);
  const coveredRef = useRef(false);
  const pathnameRef = useRef(pathname);
  const routeReadyRef = useRef<(() => void) | null>(null);
  const routeReadyAbortRef = useRef<(() => void) | null>(null);
  const routeReadyTimeoutRef = useRef<number | null>(null);
  const safetyTimeoutRef = useRef<number | null>(null);

  const resetTransition = useCallback(() => {
    if (safetyTimeoutRef.current !== null) {
      window.clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }
    routeReadyAbortRef.current?.();
    routeReadyAbortRef.current = null;
    routeReadyRef.current = null;
    if (routeReadyTimeoutRef.current !== null) {
      window.clearTimeout(routeReadyTimeoutRef.current);
      routeReadyTimeoutRef.current = null;
    }
    activeRef.current = false;
    coveredRef.current = false;
    setActive(false);
  }, []);

  useEffect(() => {
    const previousPathname = pathnameRef.current;
    pathnameRef.current = pathname;
    if (pathname === '/workspace') {
      routeReadyRef.current?.();
      routeReadyRef.current = null;
    } else if (previousPathname !== pathname && activeRef.current) {
      resetTransition();
    }
  }, [pathname, resetTransition]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resetTransition();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [resetTransition]);

  const startWorkspaceTransition = useCallback(() => {
    if (activeRef.current) return;
    activeRef.current = true;
    coveredRef.current = false;
    setActive(true);
    safetyTimeoutRef.current = window.setTimeout(() => {
      if (!activeRef.current) return;
      if (pathnameRef.current !== '/workspace') {
        try {
          router.replace('/workspace');
        } catch (error) {
          console.error('Unable to complete the workspace route transition.', error);
        }
      }
      resetTransition();
    }, 3000);
  }, [resetTransition, router]);

  const onCover = useCallback(async () => {
    if (coveredRef.current) return;
    coveredRef.current = true;
    window.scrollTo(0, 0);

    let routeIsReady = pathnameRef.current === '/workspace';
    let fontsAreReady = false;
    let complete: (() => void) | null = null;
    const routeAndFontsReady = new Promise<void>((resolve) => {
      let settled = false;
      const settle = () => {
        if (settled) return;
        settled = true;
        if (routeReadyTimeoutRef.current !== null) {
          window.clearTimeout(routeReadyTimeoutRef.current);
          routeReadyTimeoutRef.current = null;
        }
        routeReadyRef.current = null;
        routeReadyAbortRef.current = null;
        resolve();
      };
      routeReadyTimeoutRef.current = window.setTimeout(settle, 4000);
      routeReadyAbortRef.current = settle;

      complete = () => {
        if (settled || !routeIsReady || !fontsAreReady) return;
        settle();
      };
      routeReadyRef.current = () => {
        routeIsReady = true;
        complete?.();
      };
      Promise.resolve(document.fonts?.ready)
        .catch(() => undefined)
        .then(() => {
          fontsAreReady = true;
          complete?.();
        });
      complete();
    });

    try {
      router.push('/workspace');
      await routeAndFontsReady;
    } finally {
      routeReadyAbortRef.current?.();
    }
  }, [router]);

  const onComplete = useCallback(() => {
    resetTransition();
  }, [resetTransition]);

  return (
    <WorkspaceTransitionContext.Provider value={startWorkspaceTransition}>
      <WorkspaceTransitionActiveContext.Provider value={active}>
        {children}
        {active && <RadialTunnel onCover={onCover} onComplete={onComplete} />}
      </WorkspaceTransitionActiveContext.Provider>
    </WorkspaceTransitionContext.Provider>
  );
}
