'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, CheckCircle2, CircleUserRound, KeyRound, LogOut, ShieldAlert, UserRound } from 'lucide-react';
import {
  AuthErrorSummary,
  AuthField,
  type AuthErrorItem,
} from '@/components/auth/AuthField';
import { useAuth } from '@/components/auth/AuthProvider';
import { Logo } from '@/components/Logo';
import { activeClientProject, leaveClientProject, closeClientProject, clearClientProjectCache } from '@/lib/client-projects';
import { FreelancerProfileEditor } from '@/components/freelancers/FreelancerProfileEditor';
import { Button, Card } from '@/components/ui/AuthPrimitives';
import {
  ALLOWED_CURRENCIES,
  type AuthUser,
  type Currency,
  type FocusArea,
} from '@/lib/auth';
import { evaluatePassword } from '@/lib/auth/password-policy';
import { clearFreelancerGuestStorage } from '@/lib/freelancer-guest-storage';

const FOCUS_OPTIONS: readonly { value: FocusArea; label: string }[] = [
  { value: 'websites', label: 'Websites' },
  { value: 'branding', label: 'Logos and branding' },
  { value: 'both', label: 'Both' },
];

const ACCOUNT_SECTIONS = [
  { href: '#profile', label: 'Profile', Icon: UserRound },
  { href: '#security', label: 'Security', Icon: KeyRound },
  { href: '#danger-zone', label: 'Danger zone', Icon: ShieldAlert },
] as const;

export function AccountView({ initialUser }: { initialUser: AuthUser }) {
  const router = useRouter();
  const { setUser, authFetch } = useAuth();
  const [accountUser, setAccountUser] = useState<AuthUser>(initialUser);

  const [name, setName] = useState(initialUser.name);
  const [business, setBusiness] = useState(initialUser.business ?? '');
  const [focus, setFocus] = useState<FocusArea>(initialUser.focus ?? 'websites');
  const [rateAmount, setRateAmount] = useState(
    initialUser.hourlyRate ? String(initialUser.hourlyRate.amount) : '',
  );
  const [rateCurrency, setRateCurrency] = useState<Currency>(
    initialUser.hourlyRate?.currency ?? 'USD',
  );

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState('');
  const [profileErrors, setProfileErrors] = useState<AuthErrorItem[]>([]);
  const profileSummaryRef = useRef<HTMLDivElement>(null);
  const [accountActionError, setAccountActionError] = useState('');
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [guestLogoutBusy, setGuestLogoutBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<AuthErrorItem[]>([]);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [logoutAllConfirmOpen, setLogoutAllConfirmOpen] = useState(false);
  const logoutAllDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser, setUser]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (deleteDialogOpen && !dialog.open) {
      dialog.showModal();
    } else if (!deleteDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [deleteDialogOpen]);

  useEffect(() => {
    const dialog = logoutAllDialogRef.current;
    if (!dialog) return;
    if (logoutAllConfirmOpen && !dialog.open) {
      dialog.showModal();
    } else if (!logoutAllConfirmOpen && dialog.open) {
      dialog.close();
    }
  }, [logoutAllConfirmOpen]);

  if (accountUser.guest) {
    async function signOutGuest() {
      setGuestLogoutBusy(true);
      setAccountActionError('');
      try {
        const response = await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
        });
        if (!response.ok) throw new Error('Could not sign out of guest mode. Please retry.');
        if (accountUser.role === 'freelancer') {
          clearFreelancerGuestStorage(accountUser.id);
        }
        setUser(null);
        router.replace('/');
      } catch (cause) {
        setAccountActionError(
          cause instanceof Error ? cause.message : 'Could not sign out of guest mode. Please retry.',
        );
      } finally {
        setGuestLogoutBusy(false);
      }
    }

    return (
      <div className="min-h-dvh bg-cream text-forestDeep">
        <AccountTopbar role={accountUser.role} />
        <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
          <Card className="mx-auto max-w-2xl space-y-5 p-7 sm:p-9">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-forest/10 text-forest">
              <CircleUserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-coralText">Account access</p>
              <h1 className="mt-2 font-display text-3xl font-semibold">Guest session</h1>
              <p className="mt-2 text-base leading-relaxed text-forestDeep/75">
                You are using Rhea as a guest. Create an account to save your briefs and keep your work available across devices.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-forest px-5 py-3 text-base font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              Create account
            </Link>
            <Button
              variant="secondary"
              disabled={guestLogoutBusy}
              onClick={() => void signOutGuest()}
            >
              {guestLogoutBusy ? 'Signing out…' : 'Sign out of guest mode'}
            </Button>
          </div>
          {accountActionError ? (
            <p role="alert" className="text-sm text-coralInk">{accountActionError}</p>
          ) : null}
          </Card>
        </main>
      </div>
    );
  }

  async function handleProfileSave(event: React.FormEvent) {
    event.preventDefault();
    setProfileStatus('');
    const errors: AuthErrorItem[] = [];
    if (name.trim().length < 2 || name.trim().length > 60) {
      errors.push({
        fieldId: 'acc-name',
        message: 'Name must be between 2 and 60 characters.',
      });
    }
    const parsedRate =
      accountUser.role === 'freelancer' && rateAmount.trim().length > 0
        ? Number(rateAmount)
        : null;
    if (
      accountUser.role === 'freelancer' &&
      rateAmount.trim().length > 0 &&
      (!Number.isFinite(parsedRate) || parsedRate! < 1 || parsedRate! > 100_000)
    ) {
      errors.push({
        fieldId: 'acc-rate',
        message: 'Hourly rate must be between 1 and 100,000.',
      });
    }
    if (errors.length > 0) {
      setProfileErrors(errors);
      profileSummaryRef.current?.focus();
      return;
    }

    setProfileErrors([]);
    setProfileSaving(true);
    try {
      const response = await authFetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          business: business.trim() ? business.trim() : null,
          focus,
          ...(accountUser.role === 'freelancer'
            ? {
                hourlyRate:
                  parsedRate !== null
                    ? { amount: parsedRate, currency: rateCurrency }
                    : null,
              }
            : {}),
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        user?: AuthUser;
        message?: string;
      };
      if (!response.ok || !data.user) {
        setProfileErrors([
          {
            fieldId: 'acc-name',
            message: data.message ?? 'Could not save profile changes.',
          },
        ]);
        return;
      }
      setAccountUser(data.user);
      setUser(data.user);
      setProfileStatus('Profile saved.');
    } catch {
      setProfileErrors([
        {
          fieldId: 'acc-name',
          message: 'Network error saving profile changes. Please retry.',
        },
      ]);
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleChangePassword(event: React.FormEvent) {
    event.preventDefault();
    setPasswordStatus('');
    const errors: AuthErrorItem[] = [];
    if (!currentPassword) {
      errors.push({
        fieldId: 'acc-cur-pw',
        message: 'Enter your current password.',
      });
    }
    const check = evaluatePassword(newPassword, accountUser.email);
    if (!check.valid) {
      errors.push({
        fieldId: 'acc-new-pw',
        message: check.reason ?? 'Choose a stronger password.',
      });
    }
    if (newPassword !== confirmNewPassword) {
      errors.push({
        fieldId: 'acc-confirm-pw',
        message: 'New passwords do not match.',
      });
    }
    if (errors.length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setPasswordErrors([]);
    setPasswordSaving(true);
    try {
      const response = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmNewPassword,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string };
      if (!response.ok || !data.ok) {
        setPasswordErrors([
          {
            fieldId: 'acc-cur-pw',
            message: data.message ?? 'Could not update password.',
          },
        ]);
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordStatus('Password updated and other devices signed out.');
    } catch {
      setPasswordErrors([
        {
          fieldId: 'acc-cur-pw',
          message: 'Network error updating password. Please retry.',
        },
      ]);
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleLogout(allDevices: boolean) {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setAccountActionError('');
    try {
      if (activeClientProject(accountUser.id) && !(await leaveClientProject())) {
        throw new Error('Could not save your project. Return to your workspace and retry before signing out.');
      }
      const response = await fetch(allDevices ? '/api/auth/logout-all' : '/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) throw new Error('Could not sign out. Please retry.');
      if (accountUser.role === 'client') closeClientProject();
      setUser(null);
      router.replace('/');
    } catch (cause) {
      setAccountActionError(
        cause instanceof Error ? cause.message : 'Could not sign out. Please retry.',
      );
    } finally {
      setLogoutBusy(false);
    }
  }

  async function handleDeleteAccount(event: React.FormEvent) {
    event.preventDefault();
    setDeleteError('');
    if (!deletePassword) {
      setDeleteError('Enter your password to confirm deletion.');
      return;
    }
    setDeleting(true);
    try {
      const response = await authFetch('/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string };
      if (!response.ok || !data.ok) {
        setDeleteError(data.message ?? 'Could not delete your account.');
        return;
      }
      setDeleteDialogOpen(false);
      if (accountUser.role === 'client') { closeClientProject(); clearClientProjectCache(accountUser.id); }
      setUser(null);
      router.push('/login');
      router.refresh();
    } catch {
      setDeleteError('Network error deleting your account. Please retry.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-cream text-forestDeep">
      <AccountTopbar role={accountUser.role} />
      <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
        <section className="mb-7 flex flex-wrap items-end justify-between gap-5 rounded-3xl border border-forest/10 bg-creamSoft/55 p-5 sm:p-7">
          <div className="flex items-start gap-4">
            <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-forest text-cream sm:flex">
              <CircleUserRound className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-coralText">Your account</p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Account settings
              </h1>
              <p className="mt-2 text-sm text-forestDeep/75">
                Manage your profile, sign-in security, and account access.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">{accountUser.name}</span>
                <span aria-hidden="true" className="text-forestDeep/35">•</span>
                <span className="text-forestDeep/70">{accountUser.email}</span>
                <span className="rounded-full bg-forest/10 px-2.5 py-1 text-xs font-semibold capitalize text-forestDeep">
                  {accountUser.role}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" disabled={logoutBusy} onClick={() => void handleLogout(false)}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{logoutBusy ? 'Signing out…' : 'Sign out'}</span>
            </Button>
            <Button variant="ghost" disabled={logoutBusy} onClick={() => {
              setAccountActionError('');
              setLogoutAllConfirmOpen(true);
            }} className="text-sm">
              {logoutBusy ? 'Signing out…' : 'Sign out all devices'}
            </Button>
          </div>
        </section>

        {accountActionError ? (
          <div role="alert" className="mb-6 rounded-xl border border-coral/40 bg-coral/10 px-4 py-3 text-sm text-coralInk">
            {accountActionError}
          </div>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24">
            <nav aria-label="Account settings sections" className="flex gap-2 overflow-x-auto rounded-2xl border border-forest/10 bg-white/70 p-2 lg:grid lg:gap-1">
              {(accountUser.role === 'freelancer'
                ? [
                    ...ACCOUNT_SECTIONS.slice(0, 1),
                    { href: '#freelancer-profile', label: 'Freelancer profile', Icon: UserRound },
                    ...ACCOUNT_SECTIONS.slice(1),
                  ]
                : ACCOUNT_SECTIONS
              ).map(({ href, label, Icon }) => (
                <a
                  key={href}
                  href={href}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    label === 'Danger zone'
                      ? 'text-[#993524] hover:bg-[#B8432F]/8'
                      : 'text-forestDeep/80 hover:bg-forest/8 hover:text-forestDeep'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </a>
              ))}
            </nav>
            <div className="mt-4 hidden rounded-2xl border border-forest/10 bg-white/55 p-4 text-sm leading-relaxed text-forestDeep/70 lg:block">
              <p className="font-semibold text-forestDeep">Need to get back?</p>
              <p className="mt-1">Your workspace and conversations are always one click away.</p>
              <Link
                href={accountUser.role === 'freelancer' ? '/freelancer' : '/workspace'}
                className="mt-3 inline-flex items-center gap-1 font-semibold text-forest underline underline-offset-4"
              >
                Open workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </aside>

      {/* Profile form */}
      <div className="min-w-0 space-y-6">
      <Card id="profile" className="scroll-mt-24 p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-forest/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-coralText">Personal details</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Profile</h2>
            <p className="mt-1 text-sm text-forestDeep/70">Update how your account is identified across Rhea.</p>
          </div>
          <UserRound className="hidden h-5 w-5 text-forest/60 sm:block" aria-hidden="true" />
        </div>
        <div className="mt-4">
          <AuthErrorSummary ref={profileSummaryRef} errors={profileErrors} />
        </div>
        <form onSubmit={handleProfileSave} noValidate className="mt-4 space-y-5">
          <AuthField
            id="acc-name"
            label="Full name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <AuthField
            id="acc-business"
            label={
              accountUser.role === 'client'
                ? 'Business or company name (optional)'
                : 'Studio or trading name (optional)'
            }
            value={business}
            onChange={(e) => setBusiness(e.target.value)}
          />
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-forestDeep">
              What do you mostly work on?
            </legend>
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
              {FOCUS_OPTIONS.map((opt) => {
                const selected = focus === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border px-3 py-2 text-sm font-medium focus-within:outline-2 focus-within:outline-forest ${
                      selected
                        ? 'border-forest bg-forest text-cream'
                        : 'border-forest/25 bg-cream text-forestDeep'
                    }`}
                  >
                    <input
                      type="radio"
                      name="acc-focus"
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

          {accountUser.role === 'freelancer' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <AuthField
                  id="acc-rate"
                  label="Hourly rate (optional)"
                  type="number"
                  min={1}
                  max={100000}
                  step="any"
                  value={rateAmount}
                  onChange={(e) => setRateAmount(e.target.value)}
                  hint="Used for your private effort estimates."
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="acc-currency"
                  className="block text-sm font-medium text-forestDeep"
                >
                  Currency
                </label>
                <select
                  id="acc-currency"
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
          )}

          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={profileSaving}>
              {profileSaving ? 'Saving…' : 'Save'}
            </Button>
            <p
              role="status"
              aria-live="polite"
              className="text-sm font-medium text-forest"
            >
              {profileStatus && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{profileStatus}</span>
                </span>
              )}
            </p>
          </div>
        </form>
      </Card>

      {accountUser.role === 'freelancer' ? (
        <div id="freelancer-profile" className="scroll-mt-24">
          <FreelancerProfileEditor defaultName={accountUser.name} />
        </div>
      ) : null}

      {/* Change password */}
      <Card id="security" className="scroll-mt-24 p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-forest/10 pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-coralText">Sign-in protection</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Security</h2>
            <p className="mt-1 text-sm text-forestDeep/70">Use a strong password you don’t reuse elsewhere.</p>
          </div>
          <KeyRound className="hidden h-5 w-5 text-forest/60 sm:block" aria-hidden="true" />
        </div>
        <h3 className="font-semibold">Change password</h3>
        <div className="mt-4">
          <AuthErrorSummary errors={passwordErrors} />
        </div>
        <form onSubmit={handleChangePassword} noValidate className="mt-4 space-y-5">
          <AuthField
            id="acc-cur-pw"
            label="Current password"
            isPassword
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <AuthField
            id="acc-new-pw"
            label="New password"
            isPassword
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <AuthField
            id="acc-confirm-pw"
            label="Confirm new password"
            isPassword
            autoComplete="new-password"
            value={confirmNewPassword}
            onChange={(e) => setConfirmNewPassword(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={passwordSaving}>
              {passwordSaving ? 'Updating…' : 'Update password'}
            </Button>
            <p
              role="status"
              aria-live="polite"
              className="text-sm font-medium text-forest"
            >
              {passwordStatus && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{passwordStatus}</span>
                </span>
              )}
            </p>
          </div>
        </form>
      </Card>

      {/* Danger zone */}
      <Card id="danger-zone" className="scroll-mt-24 border-[#B8432F]/30 bg-[#fff8f5] p-5 sm:p-7">
        <div className="flex items-center gap-2 text-[#B8432F]">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          <h2 className="font-display text-2xl font-semibold">Danger zone</h2>
        </div>
        <p className="mt-2 text-sm text-forestDeep/85">
          Permanently delete your account, active sessions, and any saved briefs. This cannot be undone.
        </p>
        <div className="mt-4">
          <Button variant="danger" onClick={() => setDeleteDialogOpen(true)}>
            Delete my account
          </Button>
        </div>
      </Card>

      <dialog
        ref={logoutAllDialogRef}
        aria-labelledby="logout-all-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          setLogoutAllConfirmOpen(false);
          setAccountActionError('');
        }}
        className="m-auto w-[min(92vw,460px)] rounded-2xl border border-forest/20 bg-cream p-6 text-forestDeep shadow-xl backdrop:bg-forestDeep/50"
      >
        <h2 id="logout-all-dialog-title" className="font-display text-2xl font-semibold">
          Sign out on all devices?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-forestDeep/80">
          This will end every active session, including this one. You’ll need to sign in again to continue.
        </p>
        {accountActionError ? (
          <p role="alert" className="mt-3 text-sm font-medium text-coralInk">{accountActionError}</p>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button
            variant="secondary"
            disabled={logoutBusy}
            onClick={() => {
              setLogoutAllConfirmOpen(false);
              setAccountActionError('');
            }}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={logoutBusy}
            onClick={() => void handleLogout(true)}
          >
            {logoutBusy ? 'Signing out…' : 'Sign out all devices'}
          </Button>
        </div>
      </dialog>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          setDeleteDialogOpen(false);
        }}
        className="m-auto w-[min(92vw,460px)] rounded-2xl border border-forest/20 bg-cream p-6 text-forestDeep shadow-xl backdrop:bg-forestDeep/50"
      >
        <h2 id="delete-dialog-title" className="font-display text-2xl font-semibold">
          Delete your account?
        </h2>
        <p className="mt-2 text-sm text-forestDeep/85">
          Enter your password to permanently delete your profile, sessions, and saved briefs.
        </p>
        <form onSubmit={handleDeleteAccount} noValidate className="mt-5 space-y-4">
          <AuthField
            id="delete-acc-password"
            label="Password"
            isPassword
            autoComplete="current-password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            error={deleteError || undefined}
          />
          {deleteError && (
            <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-[#B8432F]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{deleteError}</span>
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteDialogOpen(false);
                setDeletePassword('');
                setDeleteError('');
              }}
            >
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={deleting}>
              {deleting ? 'Deleting…' : 'Confirm delete'}
            </Button>
          </div>
        </form>
      </dialog>
      </div>
      </div>
      </main>
    </div>
  );
}

function AccountTopbar({ role }: { role: AuthUser['role'] }) {
  const homeHref = role === 'freelancer' ? '/freelancer' : '/workspace';
  const links = role === 'freelancer'
    ? [
        { href: '/freelancer', label: 'Home' },
        { href: '/freelancer/find-work', label: 'Find work' },
        { href: '/freelancer/projects', label: 'Projects' },
        { href: '/inbox', label: 'Messages' },
      ]
    : [
        { href: '/workspace', label: 'Workspace' },
        { href: '/freelancers', label: 'Find freelancers' },
        { href: '/inbox', label: 'Messages' },
      ];

  return (
    <header className="sticky top-0 z-30 border-b border-forest/10 bg-cream/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href={homeHref} aria-label="Rhea home" className="shrink-0">
          <Logo variant="light" width={96} />
        </Link>
        <nav aria-label="Main navigation" className="min-w-0 max-w-[calc(100vw-130px)] overflow-x-auto flex items-center gap-1 sm:max-w-none">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="whitespace-nowrap rounded-xl px-2.5 py-2 text-xs font-medium text-forestDeep/80 transition-colors hover:bg-forest/8 hover:text-forestDeep sm:px-3 sm:text-sm"
            >
              {label}
            </Link>
          ))}
          <span aria-current="page" className="whitespace-nowrap rounded-xl bg-forest px-2.5 py-2 text-xs font-semibold text-cream sm:px-3 sm:text-sm">
            Account
          </span>
        </nav>
      </div>
    </header>
  );
}
