'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import {
  AuthErrorSummary,
  AuthField,
  type AuthErrorItem,
} from '@/components/auth/AuthField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/AuthPrimitives';
import type { AuthUser, UserRole } from '@/lib/auth';
import { LoginSchema } from '@/lib/auth/schemas';
import { continueAsGuest } from '@/lib/auth-client';
import { SemanticActionButton } from '@/components/anim/SemanticActionButton';

export function LoginForm({ nextPath = '/workspace' }: { nextPath?: string }) {
  const router = useRouter();
  const { user, accountsAvailable, setUser } = useAuth();
  const reducedMotion = useReducedMotion() ?? false;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [summaryErrors, setSummaryErrors] = useState<AuthErrorItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [guestPending, setGuestPending] = useState<string | null>(null);
  const [accountsDisabled, setAccountsDisabled] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const backTimerRef = useRef<number | null>(null);

  const unavailable = !accountsAvailable || accountsDisabled;

  useEffect(
    () => () => {
      if (backTimerRef.current !== null) {
        window.clearTimeout(backTimerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (user && !user.guest) {
      const target = user.role === 'freelancer' && nextPath === '/workspace' ? '/freelancer' : nextPath;
      router.replace(target);
    }
  }, [nextPath, router, user]);

  function focusSummary() {
    window.requestAnimationFrame(() => {
      summaryRef.current?.focus();
    });
  }

  function validateFields(): AuthErrorItem[] {
    const errors: AuthErrorItem[] = [];
    const nextFieldErrors: Record<string, string> = {};

    const emailCheck = LoginSchema.shape.email.safeParse(email);
    if (!emailCheck.success) {
      const msg = 'Enter a valid email address.';
      nextFieldErrors.email = msg;
      errors.push({ fieldId: 'login-email', message: msg });
    }

    if (password.length === 0) {
      const msg = 'Enter your password.';
      nextFieldErrors.password = msg;
      errors.push({ fieldId: 'login-password', message: msg });
    }

    setFieldErrors(nextFieldErrors);
    return errors;
  }

  function validateFieldOnBlur(field: 'email' | 'password') {
    if (field === 'email') {
      const check = LoginSchema.shape.email.safeParse(email);
      setFieldErrors((prev) => ({
        ...prev,
        email: check.success ? '' : 'Enter a valid email address.',
      }));
    } else {
      setFieldErrors((prev) => ({
        ...prev,
        password: password.length > 0 ? '' : 'Enter your password.',
      }));
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const errors = validateFields();
    if (errors.length > 0) {
      setSummaryErrors(errors);
      focusSummary();
      return;
    }

    setSummaryErrors([]);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, remember }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        message?: string;
        user?: AuthUser;
      };

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after'));
        const waitText =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? ` Please wait ${retryAfter} seconds before trying again.`
            : ' Please try again later.';
        setSummaryErrors([
          {
            fieldId: 'login-email',
            message: `Too many failed sign-in attempts.${waitText}`,
          },
        ]);
        focusSummary();
        return;
      }

      if (payload.code === 'disabled' || response.status === 503) {
        setAccountsDisabled(true);
        setSummaryErrors([
          {
            fieldId: 'login-guest-btn',
            message:
              'Accounts are unavailable right now. You can continue as a guest.',
          },
        ]);
        focusSummary();
        return;
      }

      if (!response.ok || !payload.user) {
        setSummaryErrors([
          {
            fieldId: 'login-email',
            message: 'Incorrect email or password.',
          },
        ]);
        focusSummary();
        return;
      }

      setUser(payload.user);
      const target = payload.user.role === 'freelancer' && nextPath === '/workspace' ? '/freelancer' : nextPath;
      router.push(target);
      router.refresh();
    } catch {
      setSummaryErrors([
        {
          fieldId: 'login-email',
          message: 'Could not complete sign in. Please try again.',
        },
      ]);
      focusSummary();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuest(role: UserRole, label: string) {
    setGuestPending(label);
    try {
      const guestUser = await continueAsGuest(role);
      setUser(guestUser);
      router.push(role === 'freelancer' ? '/freelancer' : '/workspace');
      router.refresh();
    } catch (cause) {
      setSummaryErrors([
        {
          fieldId: 'login-guest-btn',
          message:
            cause instanceof Error
              ? cause.message
              : 'Could not start guest mode.',
        },
      ]);
      focusSummary();
    } finally {
      setGuestPending(null);
    }
  }

  return (
    <AuthLayout headline="Welcome back to your project notebook.">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: leaving ? 0 : 1, y: leaving ? 6 : 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <Link
          href="/studio"
          aria-busy={leaving}
          onClick={(event) => {
            if (
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey
            ) {
              return;
            }
            event.preventDefault();
            if (leaving) return;
            if (reducedMotion) {
              router.push('/studio');
              return;
            }
            setLeaving(true);
            backTimerRef.current = window.setTimeout(
              () => router.push('/studio'),
              280,
            );
          }}
          className="group mb-5 inline-flex items-center gap-2 rounded-lg py-1 text-sm font-medium text-[#1A3C2B] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
        >
          <motion.span
            aria-hidden="true"
            initial={reducedMotion ? false : { x: -6, opacity: 0.4 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.38, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden"
          >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          </motion.span>
        <span className="min-w-0 overflow-hidden whitespace-nowrap">Back to Puzzle board</span>
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-forestDeep">
          Sign in
        </h1>
        <p className="mt-2 text-base text-forestDeep/80">
          Open your saved briefs and continue confirming project decisions.
        </p>

        <div className="mt-6">
          <AuthErrorSummary ref={summaryRef} errors={summaryErrors} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <AuthField
            id="login-email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => validateFieldOnBlur('email')}
            error={fieldErrors.email}
            placeholder="you@studio.com"
          />

          <div className="space-y-2">
            <AuthField
              id="login-password"
              label="Password"
              isPassword
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => validateFieldOnBlur('password')}
              error={fieldErrors.password}
              placeholder="Enter your password"
            />
            <p className="text-sm text-forestDeep/75">
              Password reset is not available yet.
            </p>
          </div>

          <label className="flex min-h-12 cursor-pointer items-center gap-3 text-sm text-forestDeep">
            <input
              id="login-remember"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-forest/40 text-forest focus:ring-forest"
            />
            <span>Keep me signed in</span>
          </label>

          <Button
            type="submit"
            disabled={submitting || unavailable}
            aria-busy={submitting}
            className="w-full"
          >
            <AnimatedButtonLabel
              idleText="Sign in"
              activeText="Signing in…"
              isActive={submitting}
            />
            <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
              <ArrowRight className="h-4 w-4 shrink-0" />
            </span>
          </Button>
        </form>

        <div className="mt-8 border-t border-forest/15 pt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/register"
              className="text-sm font-semibold text-forestDeep underline underline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest"
            >
              Create an account
            </Link>
            <SemanticActionButton
              id="login-guest-btn"
              kind="go"
              variant="secondary"
              disabled={guestPending !== null}
              onClick={() => void handleGuest('client', 'guest')}
              label={guestPending === 'guest' ? 'Opening guest…' : 'Continue as guest'}
              className="min-h-11! px-4! text-sm!"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <SemanticActionButton
              kind="try"
              variant="secondary"
              disabled={guestPending !== null}
              onClick={() => void handleGuest('client', 'client')}
              label={guestPending === 'client' ? 'Opening…' : 'Try demo as Client'}
              className="w-full min-h-11! px-4! text-sm!"
            />
            <SemanticActionButton
              kind="try"
              variant="secondary"
              disabled={guestPending !== null}
              onClick={() => void handleGuest('freelancer', 'freelancer')}
              label={guestPending === 'freelancer' ? 'Opening…' : 'Try demo as Freelancer'}
              className="w-full min-h-11! px-4! text-sm!"
            />
          </div>
        </div>
      </motion.div>
    </AuthLayout>
  );
}
