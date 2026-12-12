'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Lock,
  Mail,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import { SplitText } from '@/components/anim/SplitText';
import { Logo } from '@/components/Logo';
import type { AuthUser } from '@/lib/auth';
import {
  AuthClientError,
  continueAsGuest,
  loginWithCredentials,
  registerAccount,
} from '@/lib/auth-client';
import { AUTH_NOTES, ERROR_STATES, pickCopy } from '@/lib/copy';
import RM from '@/lib/rhea-motion';

interface AuthScreenProps {
  onSuccess: (user: AuthUser) => void;
  embedded?: boolean;
  entering?: boolean;
  accountsAvailable?: boolean;
}

export function AuthScreen({
  onSuccess,
  embedded = false,
  entering = false,
  accountsAvailable = true,
}: AuthScreenProps) {
  const prefersReduced = useReducedMotion();
  const authCardRef = useRef<HTMLElement>(null);
  const modeTransitionRef = useRef(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [remember, setRemember] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [accountsDisabled, setAccountsDisabled] = useState(!accountsAvailable);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const submissionStarted = useRef(false);

  const isUnavailable = !accountsAvailable || accountsDisabled;

  function changeMode(nextMode: 'login' | 'register') {
    if (nextMode === mode || modeTransitionRef.current) return;
    const card = authCardRef.current;
    if (!card) {
      setMode(nextMode);
      setError(null);
      return;
    }

    modeTransitionRef.current = true;
    const mutate = () =>
      RM.commit(() => {
        setMode(nextMode);
        setError(null);
      });
    void RM.flipSwap(card, mutate, {
      dir: nextMode === 'register' ? 1 : -1,
    }).finally(() => {
      modeTransitionRef.current = false;
    });
  }

  async function runAuthAction(
    action: () => Promise<AuthUser>,
    animateHandoff = false,
  ) {
    if (submissionStarted.current || entering) return;
    submissionStarted.current = true;
    setError(null);
    setLoading(true);
    let succeeded = false;
    try {
      const user = await action();
      if (animateHandoff && !prefersReduced) {
        setConfirmed(true);
        await new Promise<void>((resolve) => window.setTimeout(resolve, 200));
      }
      onSuccess(user);
      succeeded = true;
    } catch (cause) {
      if (cause instanceof AuthClientError && cause.code === 'disabled') {
        setAccountsDisabled(true);
      }
      setError(
        cause instanceof Error ? cause.message : ERROR_STATES[2],
      );
    } finally {
      setConfirmed(false);
      setLoading(false);
      if (!succeeded) submissionStarted.current = false;
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isUnavailable) return;

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the terms to create an account.');
        return;
      }
      void runAuthAction(
        () =>
          registerAccount({
            name,
            email,
            password,
            confirmPassword,
            role: 'client',
            acceptedTerms: true,
          }),
        false,
      );
      return;
    }

    void runAuthAction(
      () =>
        loginWithCredentials({
          email,
          password,
          remember,
        }),
      true,
    );
  }

  return (
    <section
      ref={authCardRef}
      className={embedded ? 'relative z-10 mx-auto w-full max-w-4xl px-3 py-10 sm:px-6' : 'relative z-10 mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-10'}
    >
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="grid w-full gap-8 md:grid-cols-5 items-stretch"
      >
        <div className="md:col-span-2 flex flex-col justify-between rounded-3xl bg-forestDeep text-cream p-7 shadow-lg">
          <div>
            <div className="mb-5">
              <Logo variant="dark" width={132} />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight tracking-tight mb-3">
              <SplitText text="Receipts for every requirement." />
            </h1>
            <p className="text-sm text-cream/80 leading-relaxed">
              {pickCopy(AUTH_NOTES, mode === 'login' ? 0 : 1)}
            </p>
          </div>

          <div className="mt-8 border-t border-cream/15 pt-5">
            <p className="font-hand text-xl text-coral leading-snug mb-1">
              Never silently invented by a tool.
            </p>
            <p className="text-xs text-cream/85">
              Rules classify every line with exact quotes; people make every decision.
            </p>
          </div>
        </div>

        <div className="md:col-span-3 paper-card rounded-3xl border border-forest/15 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-forestDeep">
                {mode === 'login' ? 'Sign in to workspace' : 'Create an account'}
              </h2>
              <p className="text-xs text-forestDeep/80 mt-0.5">
                Choose your perspective and jump right in.
              </p>
            </div>
            <div
              className="inline-flex rounded-xl bg-cream p-1 border border-forest/15"
              role="group"
              aria-label="Authentication mode"
            >
              <button
                type="button"
                aria-pressed={mode === 'login'}
                onClick={() => changeMode('login')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                  mode === 'login'
                    ? 'bg-forest text-cream'
                    : 'text-forestDeep/80 hover:text-forestDeep'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                aria-pressed={mode === 'register'}
                onClick={() => changeMode('register')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                  mode === 'register'
                    ? 'bg-forest text-cream'
                    : 'text-forestDeep/80 hover:text-forestDeep'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {isUnavailable && (
            <p
              role="status"
              className="mb-4 rounded-xl border border-forest/20 bg-cream px-3.5 py-2.5 text-xs text-forestDeep"
            >
              Accounts are unavailable right now. You can continue as a guest below.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-forestDeep mb-1.5"
                >
                  Your name
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-forestDeep/65 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    disabled={isUnavailable}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Chandan H"
                    className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 disabled:opacity-60"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-forestDeep mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-forestDeep/65 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  required
                  disabled={isUnavailable}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-forestDeep mb-1.5"
              >
                Password <span className="text-forestDeep/75">(10–64 chars)</span>
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-forestDeep/65 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 10 : 1}
                  maxLength={64}
                  disabled={isUnavailable}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 disabled:opacity-60"
                />
              </div>
            </div>

            {mode === 'register' ? (
              <>
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="block text-xs font-medium text-forestDeep mb-1.5"
                  >
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-forestDeep/65 absolute left-3.5 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-confirm-password"
                      type="password"
                      required
                      minLength={10}
                      maxLength={64}
                      disabled={isUnavailable}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20 disabled:opacity-60"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-forestDeep/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    disabled={isUnavailable}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="rounded border-forest/30 text-forest focus:ring-forest"
                  />
                  <span>I accept the workspace terms of use.</span>
                </label>
              </>
            ) : (
              <label className="flex items-center gap-2 text-xs text-forestDeep/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  disabled={isUnavailable}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-forest/30 text-forest focus:ring-forest"
                />
                <span>Keep me signed in for 30 days</span>
              </label>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-coral/40 bg-coral/15 px-3.5 py-2 text-xs text-forestDeep font-medium"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || entering || isUnavailable}
              aria-busy={loading || entering}
              data-interactive-motion-surface
              data-auth-handoff={confirmed ? 'confirmed' : undefined}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-medium text-cream hover:bg-forestDeep transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              <span>
                {loading
                  ? 'Opening notebook…'
                  : mode === 'login'
                    ? 'Sign in'
                    : 'Create & enter'}
              </span>
              <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden="true">
                {confirmed ? (
                  <motion.span
                    className="inline-flex"
                    initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                    animate={{ x: [0, -2, 10], y: [0, 1, -6], rotate: [0, 0, -10], opacity: [1, 1, 0.35] }}
                    transition={{ duration: 0.18, times: [0, 0.2, 1], ease: 'easeOut' }}
                  >
                    <Send className="h-4 w-4" />
                  </motion.span>
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </span>
            </button>
          </form>

          <div className="mt-6 border-t border-forest/15 pt-4">
            <p className="text-[11px] uppercase tracking-wider text-forestDeep/75 font-mono mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-coralInk" aria-hidden="true" />
              <span>Guest access</span>
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={loading || entering}
                onClick={() => void runAuthAction(() => continueAsGuest('client'))}
                className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-left text-xs hover:border-forest hover:bg-cream/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
              >
                <span className="block font-semibold text-forestDeep">
                  Continue as guest
                </span>
                <span className="font-mono text-[11px] text-forestDeep/75">
                  2-hour workspace session without an account
                </span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
