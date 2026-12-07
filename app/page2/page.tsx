'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrandLoader } from '@/components/BrandLoader';
import { LandingExperience } from '@/components/LandingExperience';
import type { AuthUser } from '@/lib/auth';
import { useRheaStore } from '@/lib/store';

const AuthenticatedWorkspace = dynamic(
  () => import('@/components/AuthenticatedWorkspace'),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex min-h-dvh items-center justify-center bg-cream text-sm text-forestDeep/70"
        role="status"
      >
        Preparing your workspace…
      </div>
    ),
  },
);

export default function RheaAppPage() {
  const [loaderVisible, setLoaderVisible] = useState(false);
  const user = useRheaStore((state) => state.user);
  const authChecked = useRheaStore((state) => state.authChecked);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
  const resetFlow = useRheaStore((state) => state.resetFlow);
  const authenticatedInThisPage = useRef(false);
  const completeLoader = useCallback(() => setLoaderVisible(false), []);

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
  }, [setUser, setAuthChecked]);

  const handleAuthSuccess = useCallback(
    (signedInUser: AuthUser) => {
      authenticatedInThisPage.current = true;
      setAuthChecked(true);
      setUser(signedInUser);
      setLoaderVisible(true);
    },
    [setAuthChecked, setUser],
  );

  const handleLogout = useCallback(async () => {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) {
      throw new Error('Sign out request failed.');
    }
    authenticatedInThisPage.current = false;
    setUser(null);
    resetFlow();
  }, [resetFlow, setUser]);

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
    <>
      <AuthenticatedWorkspace user={user} onLogout={handleLogout} />
      {loaderVisible && <BrandLoader onComplete={completeLoader} />}
    </>
  );
}
