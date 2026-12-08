'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LandingExperience } from '@/components/LandingExperience';
import { PageTwoBackdrop } from '@/components/PageTwoBackdrop';
import { useWorkspaceTransition } from '@/components/TransitionProvider';
import type { AuthUser } from '@/lib/auth';
import { loginWithCredentials } from '@/lib/auth-client';
import { useRheaStore } from '@/lib/store';

export default function ChoosePage() {
  const router = useRouter();
  const startWorkspaceTransition = useWorkspaceTransition();
  const user = useRheaStore((state) => state.user);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
  const [sessionReady, setSessionReady] = useState(false);
  const [entering, setEntering] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const authenticatedInThisPage = useRef(false);
  const enteringRef = useRef(false);
  const demoRequestRef = useRef(false);

  useEffect(() => {
    document.body.classList.add('p2');
    return () => document.body.classList.remove('p2');
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session')
      .then((response) =>
        response.ok ? response.json() : { user: null },
      )
      .then((data: { user?: AuthUser | null }) => {
        if (cancelled || authenticatedInThisPage.current) return;
        setUser(data.user ?? null);
        setAuthChecked(true);
        setSessionReady(true);
        if (data.user) router.replace('/workspace');
      })
      .catch(() => {
        if (cancelled || authenticatedInThisPage.current) return;
        setUser(null);
        setAuthChecked(true);
        setSessionReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [router, setAuthChecked, setUser]);

  const handleAuthSuccess = useCallback(
    (signedInUser: AuthUser) => {
      if (enteringRef.current) return;
      enteringRef.current = true;
      authenticatedInThisPage.current = true;
      setEntering(true);
      setAuthChecked(true);
      setUser(signedInUser);
      startWorkspaceTransition();
    },
    [setAuthChecked, setUser, startWorkspaceTransition],
  );

  const handleDemo = useCallback(async () => {
    if (enteringRef.current || demoRequestRef.current) return;
    demoRequestRef.current = true;
    setDemoError(null);
    setDemoLoading(true);
    try {
      const demoUser = await loginWithCredentials({
        email: 'client@bakery.co',
        password: 'rhea-demo-user',
        name: 'Maya (Client)',
        role: 'client',
      });
      handleAuthSuccess(demoUser);
    } catch (cause) {
      setDemoError(
        cause instanceof Error
          ? cause.message
          : 'Could not open the demo. Please try again.',
      );
    } finally {
      demoRequestRef.current = false;
      setDemoLoading(false);
    }
  }, [handleAuthSuccess]);

  if (!sessionReady) {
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

  if (user) {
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

  return (
    <>
      <PageTwoBackdrop />
      <LandingExperience
        onSuccess={handleAuthSuccess}
        onDemo={handleDemo}
        entering={entering}
        demoLoading={demoLoading}
        demoError={demoError}
      />
    </>
  );
}
