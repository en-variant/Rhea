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

export function useWorkspaceTransition(): () => void {
  const startTransition = useContext(WorkspaceTransitionContext);
  if (!startTransition) {
    throw new Error(
      'useWorkspaceTransition must be used inside TransitionProvider.',
    );
  }
  return startTransition;
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const activeRef = useRef(false);
  const coveredRef = useRef(false);
  const pathnameRef = useRef(pathname);
  const routeReadyRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (pathname === '/workspace') {
      routeReadyRef.current?.();
      routeReadyRef.current = null;
    }
  }, [pathname]);

  const startWorkspaceTransition = useCallback(() => {
    if (activeRef.current) return;
    activeRef.current = true;
    coveredRef.current = false;
    setActive(true);
  }, []);

  const onCover = useCallback(async () => {
    if (coveredRef.current) return;
    coveredRef.current = true;
    window.scrollTo(0, 0);

    let routeIsReady = pathnameRef.current === '/workspace';
    let fontsAreReady = false;
    let complete: (() => void) | null = null;
    const routeAndFontsReady = new Promise<void>((resolve) => {
      let settled = false;
      const timeout = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        routeReadyRef.current = null;
        resolve();
      }, 4000);

      complete = () => {
        if (settled || !routeIsReady || !fontsAreReady) return;
        settled = true;
        window.clearTimeout(timeout);
        routeReadyRef.current = null;
        resolve();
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

    router.push('/workspace');
    await routeAndFontsReady;
  }, [router]);

  const onComplete = useCallback(() => {
    activeRef.current = false;
    setActive(false);
  }, []);

  return (
    <WorkspaceTransitionContext.Provider value={startWorkspaceTransition}>
      {children}
      {active && <RadialTunnel onCover={onCover} onComplete={onComplete} />}
    </WorkspaceTransitionContext.Provider>
  );
}
