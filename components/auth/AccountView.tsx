'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, LogOut, ShieldAlert } from 'lucide-react';
import {
  AuthErrorSummary,
  AuthField,
  type AuthErrorItem,
} from '@/components/auth/AuthField';
import { useAuth } from '@/components/auth/AuthProvider';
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

const FOCUS_OPTIONS: readonly { value: FocusArea; label: string }[] = [
  { value: 'websites', label: 'Websites' },
  { value: 'branding', label: 'Logos and branding' },
  { value: 'both', label: 'Both' },
];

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

  if (accountUser.guest) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-12 text-forestDeep">
        <Link
          href="/workspace"
          className="text-sm font-medium underline underline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest"
        >
          Back to workspace
        </Link>
        <Card className="mt-6 space-y-4">
          <h1 className="font-display text-3xl font-semibold">Guest session</h1>
          <p className="text-base leading-relaxed">
            You are using Rhea as a guest. Create an account to save briefs.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-forest px-5 py-3 text-base font-medium text-cream hover:bg-forestDeep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              Create account
            </Link>
            <Button
              variant="secondary"
              onClick={async () => {
                await fetch('/api/auth/logout', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: '{}',
                });
                setUser(null);
                router.push('/login');
              }}
            >
              Sign out of guest mode
            </Button>
          </div>
        </Card>
      </main>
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
    } finally {
      setPasswordSaving(false);
    }
  }

  async function handleLogout(allDevices: boolean) {
    if (activeClientProject(accountUser.id) && !(await leaveClientProject())) {
      setProfileStatus('Could not save your project. Return to your workspace and retry before signing out.');
      return;
    }
    await fetch(allDevices ? '/api/auth/logout-all' : '/api/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (accountUser.role === 'client') closeClientProject();
    setUser(null);
    router.push('/login');
    router.refresh();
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
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10 text-forestDeep space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/workspace"
            className="text-sm font-medium underline underline-offset-4 hover:text-forest focus-visible:outline-2 focus-visible:outline-forest"
          >
            Back to workspace
          </Link>
          <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight">
            Account settings
          </h1>
          <p className="mt-1 text-sm text-forestDeep/80">
            Signed in as {accountUser.email} ({accountUser.role})
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => void handleLogout(false)}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
          <Button variant="secondary" onClick={() => void handleLogout(true)}>
            <span>Sign out of all devices</span>
          </Button>
        </div>
      </div>

      {/* Profile form */}
      <Card>
        <h2 className="font-display text-2xl font-semibold">Profile</h2>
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
        <FreelancerProfileEditor defaultName={accountUser.name} />
      ) : null}

      {/* Change password */}
      <Card>
        <h2 className="font-display text-2xl font-semibold">Change password</h2>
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
      <Card className="border-[#B8432F]/40">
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
    </main>
  );
}
