// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RegisterForm } from './RegisterForm';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  refresh: vi.fn(),
  setUser: vi.fn(),
  registerAccount: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({
    user: null,
    accountsAvailable: true,
    setUser: mocks.setUser,
  }),
}));
vi.mock('@/lib/auth-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth-client')>();
  return {
    ...actual,
    registerAccount: mocks.registerAccount,
  };
});

const freelancer = {
  id: 'freelancer-1',
  email: 'freelancer@example.com',
  name: 'Freelancer',
  role: 'freelancer' as const,
};

async function completeStepOne() {
  fireEvent.change(screen.getByLabelText('Full name'), {
    target: { value: 'Rhea Freelancer' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: freelancer.email },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'Unique!Test482' },
  });
  fireEvent.change(screen.getByLabelText('Confirm password'), {
    target: { value: 'Unique!Test482' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Choose your role');
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(cleanup);

describe('freelancer registration', () => {
  it('submits the selected freelancer role without requiring optional profile fields', async () => {
    mocks.registerAccount.mockResolvedValue(freelancer);
    render(<RegisterForm initialRole="freelancer" />);

    await completeStepOne();
    expect(
      document.querySelector<HTMLInputElement>('input[name="role"][value="freelancer"]'),
    ).toBeChecked();
    fireEvent.click(document.querySelector<HTMLInputElement>('#reg-terms')!);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(mocks.registerAccount).toHaveBeenCalledWith(
        expect.objectContaining({
          email: freelancer.email,
          role: 'freelancer',
          acceptedTerms: true,
        }),
      );
    });
    expect(mocks.setUser).toHaveBeenCalledWith(freelancer);
    expect(mocks.push).toHaveBeenCalledWith('/freelancer');
  });

  it('shows backend registration errors instead of failing silently', async () => {
    mocks.registerAccount.mockRejectedValue(new Error('Account service unavailable.'));
    render(<RegisterForm initialRole="freelancer" />);

    await completeStepOne();
    fireEvent.click(document.querySelector<HTMLInputElement>('#reg-terms')!);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Account service unavailable.',
    );
    expect(mocks.setUser).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
