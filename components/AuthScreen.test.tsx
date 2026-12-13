// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AuthScreen } from './AuthScreen';

vi.mock('@/lib/rhea-motion', () => ({
  default: {
    flipSwap: vi.fn(async (_element: HTMLElement, mutate: () => void | Promise<void>) => {
      await mutate();
    }),
    commit: vi.fn(async (mutate: () => void) => mutate()),
  },
}));
import {
  continueAsGuest,
  loginWithCredentials,
  registerAccount,
} from '@/lib/auth-client';

const { reducedMotion } = vi.hoisted(() => ({ reducedMotion: { value: false } }));
vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => reducedMotion.value,
}));
vi.mock('@/lib/auth-client', () => ({
  AuthClientError: class extends Error {
    readonly code?: string;
    constructor(message: string, code?: string) {
      super(message);
      this.code = code;
    }
  },
  loginWithCredentials: vi.fn(),
  registerAccount: vi.fn(),
  continueAsGuest: vi.fn(),
}));

const user = { id: 'user-1', email: 'example@example.test', name: 'Example', role: 'client' as const };

function submitForm() {
  const email = screen.getByLabelText('Email address');
  fireEvent.change(email, { target: { value: user.email } });
  fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'StrongPass1!' } });
  const submit = within(email.closest('form')!).getByRole('button', { name: 'Sign in' });
  fireEvent.click(submit);
  return submit;
}

let originalMatchMedia: PropertyDescriptor | undefined;

beforeEach(() => {
  reducedMotion.value = false;
  vi.resetAllMocks();
  originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({
      matches: false,
      media: '',
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
});

afterEach(() => {
  cleanup();
  if (originalMatchMedia) {
    Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  } else {
    Reflect.deleteProperty(window, 'matchMedia');
  }
});

describe('AuthScreen workspace availability', () => {
  it('offers client-only sign-in, registration, and guest access', async () => {
    render(<AuthScreen onSuccess={() => undefined} />);

    expect(screen.queryByText(/Accounts are unavailable right now/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Freelancer/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Continue as guest/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    expect(await screen.findByLabelText('Your name')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Create account' })).toBeInTheDocument();
  });

  it('starts a freelancer guest session when the freelancer role is selected', async () => {
    const freelancer = { ...user, role: 'freelancer' as const, guest: true };
    vi.mocked(continueAsGuest).mockResolvedValue(freelancer);
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} role="freelancer" />);
    fireEvent.click(screen.getByRole('button', { name: /Continue as guest/ }));
    await waitFor(() => expect(continueAsGuest).toHaveBeenCalledExactlyOnceWith('freelancer'));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith(freelancer));
  });

  it('keeps auth controls enabled without the unavailable banner when accounts are down', async () => {
    vi.mocked(loginWithCredentials).mockRejectedValue(
      new Error('Accounts are unavailable right now. You can continue as a guest.'),
    );
    vi.mocked(continueAsGuest).mockResolvedValue({ ...user, guest: true });
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} accountsAvailable={false} />);

    expect(screen.queryByText('Accounts are unavailable right now. You can continue as a guest below.')).not.toBeInTheDocument();
    const form = screen.getByLabelText('Email address').closest('form')!;
    expect(within(form).getByRole('button', { name: 'Sign in' })).not.toBeDisabled();
    expect(screen.getByLabelText('Email address')).not.toBeDisabled();
    expect(screen.getByLabelText('Password')).not.toBeDisabled();
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    expect(await screen.findByLabelText('Your name')).not.toBeDisabled();
    expect(screen.getByLabelText('Confirm password')).not.toBeDisabled();
    expect(screen.getByRole('checkbox')).not.toBeDisabled();
    expect(await screen.findByRole('button', { name: 'Create account' })).not.toBeDisabled();
    fireEvent.click(screen.getByRole('tab', { name: 'Sign in' }));
    await screen.findByRole('button', { name: 'Sign in' });
    const submit = submitForm();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Accounts are unavailable right now. You can continue as a guest.',
    );
    expect(loginWithCredentials).toHaveBeenCalledOnce();
    expect(submit).not.toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /Continue as guest/ }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
  });

  it('shows inline sign-in validation instead of silently blocking empty required fields', async () => {
    render(<AuthScreen onSuccess={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please complete the required fields: email address, password.',
    );
    expect(loginWithCredentials).not.toHaveBeenCalled();
  });

  it('explains password length before submit and rejects short or mismatched passwords specifically', async () => {
    render(<AuthScreen onSuccess={() => undefined} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.change(await screen.findByLabelText('Your name'), { target: { value: 'Rhea User' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: user.email } });
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/Use 10–64 characters/);
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'short123' } });
    fireEvent.click(screen.getByRole('button', { name: 'workspace terms of use' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Rhea Notebook Terms of Use' })).getByRole('button', { name: 'I Agree' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Password must be at least 10 characters.');
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPass1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Passwords do not match.');
    expect(registerAccount).not.toHaveBeenCalled();
  });

  it('validates required registration fields inline before calling the real handler', async () => {
    render(<AuthScreen onSuccess={() => undefined} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Please complete the required fields: name, email address, password, password confirmation, terms acceptance.',
    );
    expect(registerAccount).not.toHaveBeenCalled();
  });
});

describe('sign-in acknowledgement', () => {
  it('plays the local confirmation only after successful sign-in, then enters once', async () => {
    vi.mocked(loginWithCredentials).mockResolvedValue(user);
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} />);
    const submit = submitForm();
    expect(await screen.findByRole('status', { name: 'Working' })).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(submit).not.toBeDisabled();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith(user));
    expect(loginWithCredentials).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('img', { name: 'Done' })).toBeInTheDocument();
  });

  it('keeps errors visible and never plays a success acknowledgement for them', async () => {
    vi.mocked(loginWithCredentials).mockRejectedValue(new Error('Sign-in failed'));
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} />);
    const submit = submitForm();
    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in failed');
    expect(submit).not.toHaveAttribute('data-auth-handoff');
    expect(submit).not.toBeDisabled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('skips the confirmation animation for reduced motion', async () => {
    reducedMotion.value = true;
    vi.mocked(loginWithCredentials).mockResolvedValue(user);
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} />);
    const submit = submitForm();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith(user));
    expect(submit).not.toHaveAttribute('data-auth-handoff');
  });

  it('keeps guest access on its existing direct handoff', async () => {
    vi.mocked(continueAsGuest).mockResolvedValue({ ...user, guest: true });
    vi.mocked(registerAccount).mockResolvedValue(user);
    const onSuccess = vi.fn();
    const { container } = render(<AuthScreen onSuccess={onSuccess} />);
    fireEvent.click(screen.getByRole('button', { name: /Continue as guest/ }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith({ ...user, guest: true }));
    expect(container.querySelector('[data-auth-handoff]')).toBeNull();
  });

  it('preserves registration confirmation and terms before creating an account', async () => {
    vi.mocked(registerAccount).mockResolvedValue(user);
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.change(await screen.findByLabelText('Your name'), { target: { value: 'Rhea User' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: user.email } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPass1!' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'StrongPass1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'workspace terms of use' }));
    const termsDialog = await screen.findByRole('dialog', { name: 'Rhea Notebook Terms of Use' });
    expect(termsDialog).toHaveTextContent('Your content');
    fireEvent.click(within(termsDialog).getByRole('button', { name: 'I Agree' }));
    expect(screen.getByRole('checkbox')).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(registerAccount).toHaveBeenCalledExactlyOnceWith({
      name: 'Rhea User',
      email: user.email,
      password: 'StrongPass1!',
      confirmPassword: 'StrongPass1!',
      role: 'client',
      acceptedTerms: true,
    }));
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith(user);
  });

  it('freelancer: preserves registration confirmation and terms before creating an account', async () => {
    vi.mocked(registerAccount).mockResolvedValue({ ...user, role: "freelancer" });
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} role="freelancer" />);

    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.change(await screen.findByLabelText('Your name'), { target: { value: 'Rhea User' } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: user.email } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPass1!' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'StrongPass1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'workspace terms of use' }));
    const termsDialog = await screen.findByRole('dialog', { name: 'Rhea Notebook Terms of Use' });
    expect(termsDialog).toHaveTextContent('Your content');
    fireEvent.click(within(termsDialog).getByRole('button', { name: 'I Agree' }));
    expect(screen.getByRole('checkbox')).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(registerAccount).toHaveBeenCalledExactlyOnceWith({
      name: 'Rhea User',
      email: user.email,
      password: 'StrongPass1!',
      confirmPassword: 'StrongPass1!',
      role: 'freelancer',
      acceptedTerms: true,
    }));
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith({ ...user, role: "freelancer" });
  });
});
