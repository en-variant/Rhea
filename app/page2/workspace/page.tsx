'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandLoader } from '@/components/BrandLoader';
import AuthenticatedWorkspace from '@/components/AuthenticatedWorkspace';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

export default function WorkspacePage() {
  const router = useRouter();
  const user = useRheaStore((state) => state.user);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
  const [sessionReady, setSessionReady] = useState(false);
  const [loaderVisible, setLoaderVisible] = useState(false);
  const completeLoader = useCallback(() => setLoaderVisible(false), []);

  useEffect(() => {
    let cancelled = false;
    let freshAuthentication = false;
    try {
      freshAuthentication =
        window.sessionStorage.getItem('rhea-fresh-auth') === '1';
      window.sessionStorage.removeItem('rhea-fresh-auth');
    } catch {
      freshAuthentication = false;
    }

    fetch('/api/auth/session')
      .then((response) =>
        response.ok ? response.json() : { user: null },
      )
      .then((data: { user?: AuthUser | null }) => {
        if (cancelled) return;
        if (!data.user) {
          setAuthChecked(true);
          router.replace('/page2');
          return;
        }
        setUser(data.user);
        setAuthChecked(true);
        setLoaderVisible(freshAuthentication);
        setSessionReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setAuthChecked(true);
        router.replace('/page2');
      });

    return () => {
      cancelled = true;
    };
  }, [router, setAuthChecked, setUser]);

  const handleLogout = useCallback(async () => {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) {
      throw new Error('Sign out request failed.');
    }
    setUser(null);
    router.replace('/page2');
  }, [router, setUser]);

  if (!sessionReady || !user) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center bg-cream text-sm text-forestDeep/70"
        role="status"
        aria-live="polite"
      >
        Checking your session…
      </div>
    );
  }

  return (
    <>
      <AuthenticatedWorkspace user={user} onLogout={handleLogout} />
      {loaderVisible && <BrandLoader onComplete={completeLoader} />}
    </>
  );
}
