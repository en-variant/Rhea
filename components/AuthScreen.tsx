'use client';

import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Briefcase,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { SplitText } from '@/components/anim/SplitText';
import type { AuthUser, UserRole } from '@/lib/auth';
import { loginWithCredentials } from '@/lib/auth-client';
import { AUTH_NOTES, ERROR_STATES, pickCopy } from '@/lib/copy';

interface AuthScreenProps {
  onSuccess: (user: AuthUser) => void;
  embedded?: boolean;
  showWorkspaceSelection?: boolean;
  entering?: boolean;
}

export function AuthScreen({
  onSuccess,
  embedded = false,
  showWorkspaceSelection = true,
  entering = false,
}: AuthScreenProps) {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submissionStarted = useRef(false);

  async function submitCredentials(payload: {
    email: string;
    password: string;
    name?: string;
    role?: UserRole;
  }) {
    if (submissionStarted.current || entering) return;
    submissionStarted.current = true;
    setError(null);
    setLoading(true);
    let succeeded = false;
    try {
      const user = await loginWithCredentials(payload);
      onSuccess(user);
      succeeded = true;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : ERROR_STATES[2],
      );
    } finally {
      setLoading(false);
      if (!succeeded) submissionStarted.current = false;
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void submitCredentials({
      email,
      password,
      name: mode === 'register' ? name : undefined,
      role,
    });
  }

  return (
    <section className={embedded ? 'relative z-10 mx-auto w-full max-w-4xl px-3 py-10 sm:px-6' : 'relative z-10 mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-10'}>
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="grid w-full gap-8 md:grid-cols-5 items-stretch"
      >
        {/* Editorial intro side */}
        <div className="md:col-span-2 flex flex-col justify-between rounded-3xl bg-forestDeep text-cream p-7 shadow-lg">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-cream/10 px-3 py-1 text-xs font-mono text-cream/90 mb-5">
              <ShieldCheck className="w-3.5 h-3.5 text-coral" aria-hidden="true" />
              <span>Rhea Notebook</span>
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

        {/* Auth card */}
        <div className="md:col-span-3 paper-card rounded-3xl border border-forest/15 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-forestDeep">
                {role === 'freelancer'
                  ? 'Freelancer access'
                  : mode === 'login'
                    ? 'Sign in to workspace'
                    : 'Create local account'}
              </h2>
              <p className="text-xs text-forestDeep/80 mt-0.5">
                {role === 'freelancer'
                  ? 'Freelancer sign-in and sign-up are not available yet.'
                  : 'Choose your perspective and jump right in.'}
              </p>
            </div>
            {role === 'client' && (
              <div
                className="inline-flex rounded-xl bg-cream p-1 border border-forest/15"
                role="group"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  aria-pressed={mode === 'login'}
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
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
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                    mode === 'register'
                      ? 'bg-forest text-cream'
                      : 'text-forestDeep/80 hover:text-forestDeep'
                  }`}
                >
                  Register
                </button>
              </div>
            )}
          </div>

          {showWorkspaceSelection && <div className="mb-5">
            <span className="block text-xs font-medium text-forestDeep mb-1.5">
              Choose your workspace
            </span>
            <div className="grid grid-cols-1 xs:grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={role === 'freelancer'}
                onClick={() => {
                  setRole('freelancer');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                  role === 'freelancer'
                    ? 'border-forest bg-forest text-cream'
                    : 'border-forest/20 bg-cream text-forestDeep hover:bg-creamSoft'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Freelancer / Team</span>
              </button>
              <button
                type="button"
                aria-pressed={role === 'client'}
                onClick={() => {
                  setRole('client');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer ${
                  role === 'client'
                    ? 'border-forest bg-forest text-cream'
                    : 'border-forest/20 bg-cream text-forestDeep hover:bg-creamSoft'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Client</span>
              </button>
            </div>
          </div>}

          {role === 'freelancer' ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-forest/15 bg-cream px-4 py-6 text-center sm:px-6"
            >
              <h3 className="font-display text-2xl font-semibold text-forestDeep">
                Launching Soon
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-forestDeep/80">
                Freelancer sign-in and account creation are not available yet.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRole('client');
                  setError(null);
                }}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-medium text-cream transition-colors hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Choose Client
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <>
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
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Chandan H"
                    className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-forestDeep mb-1.5"
              >
                Password <span className="text-forestDeep/75">(min 6 chars)</span>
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
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-forest/20 bg-cream pl-10 pr-3.5 py-2.5 text-sm text-forestDeep placeholder:text-forestDeep/55 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20"
                />
              </div>
            </div>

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
              disabled={loading || entering}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-medium text-cream hover:bg-forestDeep transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
            >
              <span>{loading ? 'Opening notebook…' : mode === 'login' ? 'Sign in' : 'Create & enter'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            </form>

            <div className="mt-6 border-t border-forest/15 pt-4">
              <p className="text-[11px] uppercase tracking-wider text-forestDeep/75 font-mono mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-coralInk" aria-hidden="true" />
                <span>Quick demo access</span>
              </p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={loading || entering}
                  onClick={() =>
                    void submitCredentials({
                      email: 'client@bakery.co',
                      password: 'rhea-demo-user',
                      name: 'Maya (Client)',
                      role: 'client',
                    })
                  }
                  className="rounded-xl border border-forest/20 bg-cream px-3 py-2 text-left text-xs hover:border-forest hover:bg-cream/80 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest cursor-pointer"
                >
                  <span className="block font-semibold text-forestDeep">Client Demo</span>
                  <span className="font-mono text-[11px] text-forestDeep/75">client@bakery.co</span>
                </button>
              </div>
            </div>
            </>
          )}
        </div>
      </motion.div>
    </section>
  );
}
