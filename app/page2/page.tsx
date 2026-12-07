'use client';

import { useCallback, useEffect, useRef } from 'react';
import { LandingExperience } from '@/components/LandingExperience';
import { useRouter } from 'next/navigation';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

export default function RheaAppPage() {
  const user = useRheaStore((state) => state.user);
  const authChecked = useRheaStore((state) => state.authChecked);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
  const authenticatedInThisPage = useRef(false);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then((response) =>
        response.ok ? response.json() : { user: null },
      )
      .then((data: { user?: AuthUser | null }) => {
        if (!cancelled && !authenticatedInThisPage.current) {
          setUser(data.user ?? null);
          setAuthChecked(true);
          if (data.user) router.replace('/page2/workspace');
        }
      })
      .catch(() => {
        if (!cancelled && !authenticatedInThisPage.current) {
          setUser(null);
          setAuthChecked(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [router, setUser, setAuthChecked]);

  const handleAuthSuccess = useCallback(
    (signedInUser: AuthUser) => {
      authenticatedInThisPage.current = true;
      setAuthChecked(true);
      setUser(signedInUser);
      window.sessionStorage.setItem('rhea-fresh-auth', '1');
      router.push('/page2/workspace');
    },
    [router, setAuthChecked, setUser],
  );

  if (!authChecked) {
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

  if (!user) {
    return <LandingExperience onSuccess={handleAuthSuccess} />;
  }

  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-cream text-sm text-forestDeep/70"
      role="status"
      aria-live="polite"
    >
      Opening your workspace…
    </div>
  );
}
