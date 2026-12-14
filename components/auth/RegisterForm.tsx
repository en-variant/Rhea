'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AnimatedButtonLabel } from '@/components/AnimatedButtonLabel';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Circle,
  UserRound,
} from 'lucide-react';
import {
  AuthErrorSummary,
  AuthField,
  type AuthErrorItem,
} from '@/components/auth/AuthField';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { useAuth } from '@/components/auth/AuthProvider';
import { Button } from '@/components/ui/AuthPrimitives';
import {
  ALLOWED_CURRENCIES,
  type Currency,
  type FocusArea,
  type UserRole,
} from '@/lib/auth';
import { evaluatePassword } from '@/lib/auth/password-policy';
import { RegisterSchema } from '@/lib/auth/schemas';
import {
  AuthClientError,
  continueAsGuest,
  registerAccount,
} from '@/lib/auth-client';

const FOCUS_OPTIONS: readonly { value: FocusArea; label: string }[] = [
  { value: 'websites', label: 'Websites' },
  { value: 'branding', label: 'Logos and branding' },
  { value: 'both', label: 'Both' },
];

export function RegisterForm({
  nextPath = '/workspace',
  initialRole = 'client',
}: {
  nextPath?: string;
  initialRole?: UserRole;
}) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const { user, accountsAvailable, setUser } = useAuth();

  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [role, setRole] = useState<UserRole>(initialRole);
  const [business, setBusiness] = useState('');
  const [focus, setFocus] = useState<FocusArea>('websites');
  const [rateAmount, setRateAmount] = useState('');
  const [rateCurrency, setRateCurrency] = useState<Currency>('USD');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [summaryErrors, setSummaryErrors] = useState<AuthErrorItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [accountsDisabled, setAccountsDisabled] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);

  const unavailable = !accountsAvailable || accountsDisabled;
  const passwordEval = evaluatePassword(password, email);

  useEffect(() => {
    if (user && !user.guest) {
      router.replace(nextPath);
    }
  }, [nextPath, router, user]);

  function focusSummary() {
    window.requestAnimationFrame(() => {
      summaryRef.current?.focus();
    });
  }

  function validateStep1Fields(): AuthErrorItem[] {
    const errors: AuthErrorItem[] = [];
    const nextFieldErrors: Record<string, string> = {};

    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 60) {
      const msg = 'Enter your full name (2 to 60 characters).';
      nextFieldErrors.name = msg;
      errors.push({ fieldId: 'reg-name', message: msg });
    }

    const emailCheck = RegisterSchema.shape.email.safeParse(email);
    if (!emailCheck.success) {
      const msg = emailCheck.error.issues[0]?.message ?? 'Enter a valid email address.';
      nextFieldErrors.email = msg;
      errors.push({ fieldId: 'reg-email', message: msg });
    }

    if (!passwordEval.valid) {
      const msg = passwordEval.reason ?? 'Choose a stronger password.';
      nextFieldErrors.password = msg;
      errors.push({ fieldId: 'reg-password', message: msg });
    }

    if (confirmPassword !== password || confirmPassword.length === 0) {
      const msg = 'Passwords must match.';
      nextFieldErrors.confirmPassword = msg;
      errors.push({ fieldId: 'reg-confirm-password', message: msg });
    }

    setFieldErrors((prev) => ({
      ...prev,
      name: nextFieldErrors.name ?? '',
      email: nextFieldErrors.email ?? '',
      password: nextFieldErrors.password ?? '',
      confirmPassword: nextFieldErrors.confirmPassword ?? '',
    }));

    return errors;
  }

  function validateSingleStep1Field(field: 'name' | 'email' | 'password' | 'confirmPassword') {
    const errors = validateStep1Fields();
    const targetId =
      field === 'name'
        ? 'reg-name'
        : field === 'email'
          ? 'reg-email'
          : field === 'password'
            ? 'reg-password'
            : 'reg-confirm-password';
    const matched = errors.find((e) => e.fieldId === targetId);
    setFieldErrors((prev) => ({
      ...prev,
      [field]: matched ? matched.message : '',
    }));
  }

  function handleNextStep(event: React.FormEvent) {
    event.preventDefault();
    const errors = validateStep1Fields();
    if (errors.length > 0) {
      setSummaryErrors(errors);
      focusSummary();
      return;
    }
    setSummaryErrors([]);
    setStep(2);
  }

  async function handleFinalSubmit(event: React.FormEvent) {
    event.preventDefault();

    const errors: AuthErrorItem[] = [];
    const nextFieldErrors: Record<string, string> = {};

    const parsedRate =
      role === 'freelancer' && rateAmount.trim().length > 0
        ? Number(rateAmount)
        : undefined;

    if (
      role === 'freelancer' &&
      rateAmount.trim().length > 0 &&
      (!Number.isFinite(parsedRate) || parsedRate! < 1 || parsedRate! > 100_000)
    ) {
      const msg = 'Hourly rate must be between 1 and 100,000.';
      nextFieldErrors.hourlyRate = msg;
      errors.push({ fieldId: 'reg-rate-amount', message: msg });
    }

    if (!acceptedTerms) {
      const msg = 'Please agree to the Terms and Privacy notice.';
      nextFieldErrors.acceptedTerms = msg;
      errors.push({ fieldId: 'reg-terms', message: msg });
    }

    const payload = {
      name: name.trim(),
      email: email.trim(),
      password,
      confirmPassword,
      role,
      ...(business.trim() ? { business: business.trim() } : {}),
      focus,
      ...(parsedRate !== undefined && Number.isFinite(parsedRate)
        ? { hourlyRate: { amount: parsedRate, currency: rateCurrency } }
        : {}),
      acceptedTerms: acceptedTerms as true,
    };

    if (errors.length === 0) {
      const schemaCheck = RegisterSchema.safeParse(payload);
      if (!schemaCheck.success) {
        const msg = schemaCheck.error.issues[0]?.message ?? 'Check your registration details.';
        errors.push({ fieldId: 'reg-terms', message: msg });
      }
    }

    if (errors.length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...nextFieldErrors }));
      setSummaryErrors(errors);
      focusSummary();
      return;
    }

    setSummaryErrors([]);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const createdUser = await registerAccount(payload);
      setUser(createdUser);
      const target = createdUser.role === 'freelancer' && nextPath === '/workspace' ? '/freelancer' : nextPath;
      router.push(target);
      router.refresh();
    } catch (cause) {
      if (cause instanceof AuthClientError && cause.code === 'disabled') {
        setAccountsDisabled(true);
      }
      const message =
        cause instanceof Error
          ? cause.message
          : 'Could not create your account.';
      const targetField =
        cause instanceof AuthClientError && cause.code === 'email_taken'
          ? 'reg-email'
          : 'reg-terms';
      if (targetField === 'reg-email') {
        setStep(1);
        setFieldErrors((prev) => ({ ...prev, email: message }));
      }
      setSummaryErrors([{ fieldId: targetField, message }]);
      focusSummary();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuest() {
    setGuestLoading(true);
    try {
      const guestUser = await continueAsGuest(role);
      setUser(guestUser);
      router.push(role === 'freelancer' ? '/freelancer' : '/workspace');
      router.refresh();
    } catch (cause) {
      setSummaryErrors([
        {
          fieldId: 'reg-guest-btn',
          message:
            cause instanceof Error
              ? cause.message
              : 'Could not start guest mode.',
        },
      ]);
      focusSummary();
    } finally {
      setGuestLoading(false);
    }
  }

  const strengthScale =
    password.length === 0
      ? 0
      : passwordEval.strength === 'Strong'
        ? 1
        : passwordEval.strength === 'Okay'
          ? 0.66
          : 0.33;

  const strengthColor =
    passwordEval.strength === 'Strong'
      ? 'bg-forest'
      : passwordEval.strength === 'Okay'
        ? 'bg-gold'
        : 'bg-coral';

  return (
    <AuthLayout headline="Turn a project request into a clear brief.">
      <div>
        <div className="mb-6">
          <div className="flex items-center justify-between text-sm">
            <span className="font-mono text-xs uppercase tracking-wider text-forestDeep/80">
              Step {step} of 2
            </span>
            <span className="text-sm text-forestDeep/75">
              {step === 1 ? 'Create your account' : 'How will you use Rhea?'}
            </span>
          </div>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-forest/15"
            aria-hidden="true"
          >
            <div
              className="h-full w-full origin-left rounded-full bg-forest transition-transform duration-200"
              style={{ transform: `scaleX(${step === 1 ? 0.5 : 1})` }}
            />
          </div>
        </div>

        <h1 className="font-display text-3xl font-semibold tracking-tight text-forestDeep">
          {step === 1 ? 'Create your account' : 'How will you use Rhea?'}
        </h1>
        <p className="mt-2 text-base text-forestDeep/80">
          {step === 1
            ? 'Save briefs to your account and keep every decision grounded in quotes.'
            : 'Choose your perspective so Rhea sets up the right workspace.'}
        </p>

        <div className="mt-6">
          <AuthErrorSummary ref={summaryRef} errors={summaryErrors} />
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.form
              key="register-step-1"
              initial={prefersReduced ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: -16 }}
              transition={{ duration: prefersReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleNextStep}
              noValidate
              className="space-y-5"
            >
              <AuthField
                id="reg-name"
                label="Full name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => validateSingleStep1Field('name')}
                error={fieldErrors.name}
                placeholder="Maya Lin"
              />

              <AuthField
                id="reg-email"
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => validateSingleStep1Field('email')}
                error={fieldErrors.email}
                placeholder="maya@bakery.co"
              />

              <div className="space-y-3">
                <AuthField
                  id="reg-password"
                  label="Password"
                  isPassword
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => validateSingleStep1Field('password')}
                  error={fieldErrors.password}
                  placeholder="At least 10 characters"
                />

                {/* Strength bar + readable label (usable without colour) */}
                <div className="rounded-xl border border-forest/15 bg-creamSoft/60 p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-forestDeep">Password strength</span>
                    <span className="font-mono text-xs uppercase tracking-wider text-forestDeep">
                      {password.length === 0 ? 'Not entered' : passwordEval.strength}
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-forest/15"
                    aria-hidden="true"
                  >
                    <div
                      className={`h-full w-full origin-left rounded-full transition-transform duration-200 ${strengthColor}`}
                      style={{ transform: `scaleX(${strengthScale})` }}
                    />
                  </div>
                  <ul className="space-y-1.5 text-sm" aria-label="Password requirements">
                    {[
                      {
                        label: '10 or more characters',
                        met: passwordEval.checklist.minLength,
                      },
                      {
                        label: 'Not a common password',
                        met: passwordEval.checklist.notCommon,
                      },
                      {
                        label: 'Does not contain your email',
                        met: passwordEval.checklist.noEmailLocalPart && password.length > 0,
                      },
                    ].map((req) => (
                      <li
                        key={req.label}
                        className="flex items-center justify-between gap-2 text-forestDeep"
                      >
                        <span className="flex items-center gap-2">
                          <motion.span
                            key={req.met ? 'met' : 'unmet'}
                            initial={prefersReduced ? false : { scale: 0.7 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                            className="inline-flex"
                          >
                            {req.met ? (
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-forest"
                                aria-hidden="true"
                              />
                            ) : (
                              <Circle
                                className="h-4 w-4 shrink-0 text-forestDeep/45"
                                aria-hidden="true"
                              />
                            )}
                          </motion.span>
                          <span>{req.label}</span>
                        </span>
                        <span className="font-mono text-xs text-forestDeep/80">
                          {req.met ? 'Met' : 'Not yet'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <AuthField
                  id="reg-confirm-password"
                  label="Confirm password"
                  isPassword
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => validateSingleStep1Field('confirmPassword')}
                  error={fieldErrors.confirmPassword}
                  placeholder="Re-enter your password"
                />
                {confirmPassword.length > 0 && (
                  <p className="flex items-center gap-1.5 text-sm text-forestDeep">
                    {confirmPassword === password ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
                        <span>Passwords match</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 text-[#B8432F]" aria-hidden="true" />
                        <span className="text-[#B8432F]">Passwords do not match yet</span>
                      </>
                    )}
                  </p>
                )}
              </div>

              <Button type="submit" className="w-full">
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="register-step-2"
              initial={prefersReduced ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: 16 }}
              transition={{ duration: prefersReduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleFinalSubmit}
              noValidate
              className="space-y-6"
            >
              <fieldset className="space-y-3">
                <legend className="text-sm font-medium text-forestDeep">
                  Choose your role
                </legend>
                <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
                  {[
                    {
                      value: 'client' as const,
                      title: 'Client',
                      desc: 'I need a website or logo built',
                      Icon: UserRound,
                    },
                    {
                      value: 'freelancer' as const,
                      title: 'Freelancer',
                      desc: 'I build for clients',
                      Icon: Briefcase,
                    },
                  ].map((item) => {
                    const selected = role === item.value;
                    const Icon = item.Icon;
                    return (
                      <label
                        key={item.value}
                        className={`flex cursor-pointer flex-col gap-2 rounded-2xl border p-4 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest ${
                          selected
                            ? 'border-forest bg-creamSoft'
                            : 'border-forest/20 bg-cream hover:border-forest/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={item.value}
                          checked={selected}
                          onChange={() => setRole(item.value)}
                          className="sr-only"
                        />
                        <div className="flex items-center justify-between">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-cream">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-forestDeep">
                            {selected ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
                                <span>Selected</span>
                              </>
                            ) : (
                              <>
                                <Circle className="h-4 w-4 text-forestDeep/40" aria-hidden="true" />
                                <span>Choose</span>
                              </>
                            )}
                          </span>
                        </div>
                        <span className="font-display text-lg font-semibold text-forestDeep">
                          {item.title}: {item.desc}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <AuthField
                id="reg-business"
                label={
                  role === 'client'
                    ? 'Business or company name (optional)'
                    : 'Studio or trading name (optional)'
                }
                maxLength={80}
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                placeholder={
                  role === 'client' ? 'Sunbeam Bakery' : 'Northlight Studio'
                }
              />

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium text-forestDeep">
                  What do you mostly work on?
                </legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup">
                  {FOCUS_OPTIONS.map((opt) => {
                    const selected = focus === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 py-2 text-center text-sm font-medium transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest ${
                          selected
                            ? 'border-forest bg-forest text-cream'
                            : 'border-forest/25 bg-cream text-forestDeep hover:border-forest'
                        }`}
                      >
                        <input
                          type="radio"
                          name="focus"
                          value={opt.value}
                          checked={selected}
                          onChange={() => setFocus(opt.value)}
                          className="sr-only"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {role === 'freelancer' && (
                <div className="space-y-2 rounded-2xl border border-forest/15 bg-creamSoft/60 p-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <AuthField
                        id="reg-rate-amount"
                        label="Hourly rate (optional)"
                        type="number"
                        min={1}
                        max={100000}
                        step="any"
                        value={rateAmount}
                        onChange={(e) => setRateAmount(e.target.value)}
                        error={fieldErrors.hourlyRate}
                        placeholder="75"
                      />
                    </div>
                    <div className="space-y-2">
                      <label
                        htmlFor="reg-rate-currency"
                        className="block text-sm font-medium text-forestDeep"
                      >
                        Currency
                      </label>
                      <select
                        id="reg-rate-currency"
                        value={rateCurrency}
                        onChange={(e) => setRateCurrency(e.target.value as Currency)}
                        className="min-h-12 w-full rounded-xl border border-forest/25 bg-cream px-3 py-3 text-base text-forestDeep focus-visible:outline-2 focus-visible:outline-forest"
                      >
                        {ALLOWED_CURRENCIES.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-sm text-forestDeep/80">
                    Used for your private effort estimates. Never shown to clients unless you share it.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-forest/15 bg-creamSoft/40 p-3 text-sm text-forestDeep">
                  <input
                    id="reg-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    aria-invalid={fieldErrors.acceptedTerms ? true : undefined}
                    aria-describedby={
                      fieldErrors.acceptedTerms ? 'reg-terms-error' : undefined
                    }
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-forest/40 text-forest focus:ring-forest"
                  />
                  <span>
                    I agree to the{' '}
                    <Link
                      href="/terms"
                      className="underline underline-offset-2 hover:text-forest"
                    >
                      Terms
                    </Link>{' '}
                    and{' '}
                    <Link
                      href="/privacy"
                      className="underline underline-offset-2 hover:text-forest"
                    >
                      Privacy notice
                    </Link>
                    .
                  </span>
                </label>
                {fieldErrors.acceptedTerms && (
                  <p
                    id="reg-terms-error"
                    className="flex items-start gap-1.5 text-sm font-medium text-[#B8432F]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.acceptedTerms}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSummaryErrors([]);
                    setStep(1);
                  }}
                  className="sm:w-1/3"
                >
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                  </span>
                  <span className="min-w-0 overflow-hidden whitespace-nowrap">Back</span>
                </Button>
                <Button
                  type="submit"
                  disabled={submitting || unavailable}
                  aria-busy={submitting}
                  className="sm:w-2/3"
                >
                  <AnimatedButtonLabel
                    idleText="Create account"
                    activeText="Creating account…"
                    isActive={submitting}
                  />
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden" aria-hidden="true">
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </span>
                </Button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="mt-8 border-t border-forest/15 pt-6 space-y-4">
          <p className="text-sm text-forestDeep">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-semibold underline underline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest"
            >
              Sign in
            </Link>
          </p>
          <Button
            id="reg-guest-btn"
            variant="secondary"
            disabled={guestLoading}
            onClick={() => void handleGuest()}
            className="w-full"
          >
            {guestLoading ? 'Starting guest session…' : 'Continue as guest'}
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}
