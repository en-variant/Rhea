// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AuthScreen } from './AuthScreen';
import { loginWithCredentials } from '@/lib/auth-client';

const { reducedMotion } = vi.hoisted(() => ({ reducedMotion: { value: false } }));
vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => reducedMotion.value,
}));
vi.mock('@/lib/auth-client', () => ({ loginWithCredentials: vi.fn() }));

const user = { email: 'example@example.test', name: 'Example', role: 'client' as const };

function submitForm() {
  const email = screen.getByLabelText('Email address');
  fireEvent.change(email, { target: { value: user.email } });
  fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'sample-password' } });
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
  it('offers client-only sign-in, registration, and demo access', () => {
    render(<AuthScreen onSuccess={() => undefined} />);

    expect(screen.queryByRole('button', { name: /Freelancer/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Client Demo/ })).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(screen.getByLabelText('Your name')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create & enter' })).toBeInTheDocument();
  });
});


describe('sign-in acknowledgement', () => {
  it('plays the local confirmation only after successful sign-in, then enters once', async () => {
    vi.mocked(loginWithCredentials).mockResolvedValue(user);
    const onSuccess = vi.fn();
    render(<AuthScreen onSuccess={onSuccess} />);
    const submit = submitForm();
    expect(submit).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(submit).toHaveAttribute('data-auth-handoff', 'confirmed'));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(submit).toBeDisabled();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith(user));
    expect(loginWithCredentials).toHaveBeenCalledTimes(1);
    expect(submit).not.toHaveAttribute('data-auth-handoff');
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

  it('keeps quick demo access on its existing direct handoff', async () => {
    vi.mocked(loginWithCredentials).mockResolvedValue(user);
    const onSuccess = vi.fn();
    const { container } = render(<AuthScreen onSuccess={onSuccess} />);
    fireEvent.click(screen.getByRole('button', { name: /Client Demo/ }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith(user));
    expect(container.querySelector('[data-auth-handoff]')).toBeNull();
  });
});
