'use client';

import { useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { AuthShell, type AuthMode, type AuthValues } from '@/components/auth/AuthShell';
import { Logo } from '@/components/Logo';
import type { AuthUser, UserRole } from '@/lib/auth';
import { continueAsGuest, loginWithCredentials, registerAccount } from '@/lib/auth-client';
import { ERROR_STATES } from '@/lib/copy';

interface AuthScreenProps {
  onSuccess: (user: AuthUser) => void;
  embedded?: boolean;
  entering?: boolean;
  accountsAvailable?: boolean;
  role?: UserRole;
}

export function AuthScreen({
  onSuccess,
  embedded = false,
  entering = false,
  role = 'client',
}: AuthScreenProps) {
  const prefersReduced = useReducedMotion();
  const submissionStarted = useRef(false);

  async function runAuthAction(
    action: () => Promise<AuthUser>,
    animateHandoff = false,
  ) {
    if (submissionStarted.current || entering) {
      throw new Error('Please wait before trying again.');
    }

    submissionStarted.current = true;
    try {
      const user = await action();
      if (animateHandoff && !prefersReduced) {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 200));
      }
      onSuccess(user);
    } catch (cause) {
      throw new Error(
        cause instanceof Error && cause.message ? cause.message : ERROR_STATES[2],
      );
    } finally {
      submissionStarted.current = false;
    }
  }

  function handleSubmit(mode: AuthMode, values: AuthValues) {
    if (mode === 'signup') {
      if (values.password !== values.confirmPassword) {
        throw new Error('Passwords do not match.');
      }
      if (!values.acceptedTerms) {
        throw new Error('Please accept the terms to create an account.');
      }
      return runAuthAction(() =>
        registerAccount({
          name: values.name,
          email: values.email,
          password: values.password,
          confirmPassword: values.confirmPassword,
          role,
          acceptedTerms: true,
        }),
      );
    }

    return runAuthAction(
      () =>
        loginWithCredentials({
          email: values.email,
          password: values.password,
          remember: values.remember,
        }),
      true,
    );
  }

  function handleGuest() {
    return runAuthAction(() => continueAsGuest(role));
  }

  return (
    <AuthShell
      initialMode="signin"
      logo={<Logo variant="light" width={132} />}
      onGuest={handleGuest}
      onSubmit={handleSubmit}
      embedded={embedded}
      entering={entering}
    />
  );
}
