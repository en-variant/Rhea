'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LandingExperience } from '@/components/LandingExperience';
import { PageTwoBackdrop } from '@/components/PageTwoBackdrop';
import { useWorkspaceTransition } from '@/components/TransitionProvider';
import type { AuthUser } from '@/lib/auth';
import { continueAsGuest } from '@/lib/auth-client';
import { useRheaStore } from '@/lib/store';

export default function ChoosePage() {
  const router = useRouter();
  const pathname = usePathname();
  const startWorkspaceTransition = useWorkspaceTransition();
  const user = useRheaStore((state) => state.user);
  const setUser = useRheaStore((state) => state.setUser);
  const setAuthChecked = useRheaStore((state) => state.setAuthChecked);
  const [sessionReady, setSessionReady] = useState(false);
  const [entering, setEntering] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [accountsAvailable, setAccountsAvailable] = useState(true);
  const authenticatedInThisPage = useRef(false);
  const enteringRef = useRef(false);
  const demoRequestRef = useRef(false);
  const demoRequestIdRef = useRef(0);
  const sessionRequestIdRef = useRef(0);
  const previousPathnameRef = useRef(pathname);

  const resetEntryFlags = useCallback(() => {
    enteringRef.current = false;
    demoRequestRef.current = false;
    demoRequestIdRef.current += 1;
    setEntering(false);
    setDemoLoading(false);
    setDemoError(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const requestId = ++sessionRequestIdRef.current;
    setSessionError(null);
    try {
      const response = await fetch('/api/auth/session');
      if (!response.ok) throw new Error('Unable to verify your current session.');
      const data: { user?: AuthUser | null; accountsAvailable?: boolean } =
        await response.json();
      if (
        requestId !== sessionRequestIdRef.current ||
        authenticatedInThisPage.current
      ) {
        return;
      }
      if (typeof data.accountsAvailable === 'boolean') {
        setAccountsAvailable(data.accountsAvailable);
      }
      if (data.user?.role === 'freelancer') {
        const logoutResponse = await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (!logoutResponse.ok) {
          throw new Error('Unable to clear the old freelancer session.');
        }
        setUser(null);
        setAuthChecked(true);
        setSessionReady(true);
        router.replace('/choose?freelancer=launching-soon');
        return;
      }
      setUser(data.user ?? null);
      setAuthChecked(true);
      setSessionReady(true);
      if (data.user) router.replace('/workspace');
    } catch (cause) {
      if (
        requestId !== sessionRequestIdRef.current ||
        authenticatedInThisPage.current
      ) {
        return;
      }
      setUser(null);
      setAuthChecked(true);
      setSessionReady(true);
      setSessionError(
        cause instanceof Error
          ? cause.message
          : 'Unable to verify your current session.',
      );
    }
  }, [router, setAuthChecked, setUser]);

  useEffect(() => {
    document.body.classList.add('p2');
    return () => document.body.classList.remove('p2');
  }, []);

  useEffect(() => {
    const request = window.setTimeout(() => void refreshSession(), 0);
    return () => {
      window.clearTimeout(request);
      sessionRequestIdRef.current += 1;
    };
  }, [refreshSession]);

  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    resetEntryFlags();
    if (pathname === '/choose') {
      authenticatedInThisPage.current = false;
      const request = window.setTimeout(() => void refreshSession(), 0);
      return () => window.clearTimeout(request);
    }
  }, [pathname, refreshSession, resetEntryFlags]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      resetEntryFlags();
      authenticatedInThisPage.current = false;
      void refreshSession();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [refreshSession, resetEntryFlags]);

  useEffect(() => {
    if (!entering) return;
    const safetyReset = window.setTimeout(() => {
      if (pathname !== '/choose') return;
      enteringRef.current = false;
      setEntering(false);
    }, 3000);
    return () => window.clearTimeout(safetyReset);
  }, [entering, pathname]);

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
    const requestId = ++demoRequestIdRef.current;
    setDemoError(null);
    setDemoLoading(true);
    try {
      const demoUser = await continueAsGuest('client');
      if (requestId !== demoRequestIdRef.current) return;
      handleAuthSuccess(demoUser);
    } catch (cause) {
      if (requestId !== demoRequestIdRef.current) return;
      setDemoError(
        cause instanceof Error
          ? cause.message
          : 'Could not open the demo. Please try again.',
      );
    } finally {
      if (requestId === demoRequestIdRef.current) {
        demoRequestRef.current = false;
        setDemoLoading(false);
      }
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
      {sessionError && (
        <p role="alert" className="fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-xl border border-coral/40 bg-cream px-4 py-3 text-sm text-coralInk shadow-lg">
          {sessionError}
        </p>
      )}
      <LandingExperience
        onSuccess={handleAuthSuccess}
        onDemo={handleDemo}
        entering={entering}
        demoLoading={demoLoading}
        demoError={demoError}
        accountsAvailable={accountsAvailable}
      />
    </>
  );
}
