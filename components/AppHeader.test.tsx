// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AppHeader } from './AppHeader';

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

beforeEach(() => {
  originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    },
  });
});

afterEach(() => {
  cleanup();
  if (originalShowModal) {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  }
  if (originalClose) {
    Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
  } else {
    Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  }
});

function renderHeader(onLogout: () => Promise<void>) {
  return render(
    <AppHeader
      user={{ id: 'user-1', name: 'Rhea User', email: 'user@example.com', role: 'freelancer' }}
      currentStep={1}
      hasAnalysis={false}
      canReset={false}
      onSelectStep={vi.fn()}
      onReset={vi.fn()}
      onLogout={onLogout}
    />,
  );
}

describe('AppHeader sign-out confirmation', () => {
  it('keeps logged-in actions accessible without showing guest account links', () => {
    renderHeader(vi.fn().mockResolvedValue(undefined));

    expect(screen.getByRole('link', { name: 'Account' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.getByLabelText('Options')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign in' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Create account' })).not.toBeInTheDocument();
  });

  it('opens the sign-out confirmation from the logo', async () => {
    const onLogout = vi.fn().mockResolvedValue(undefined);
    renderHeader(onLogout);

    fireEvent.click(screen.getByRole('button', { name: /Open sign-out confirmation/ }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(onLogout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('keeps the user signed in when the confirmation is cancelled', async () => {
    const onLogout = vi.fn().mockResolvedValue(undefined);
    renderHeader(onLogout);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('closes on Escape without signing out', async () => {
    const onLogout = vi.fn().mockResolvedValue(undefined);
    renderHeader(onLogout);

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    fireEvent(
      screen.getByRole('dialog'),
      new Event('cancel', { bubbles: false, cancelable: true }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('signs out only after confirmation and reports failures in the dialog', async () => {
    const onLogout = vi.fn().mockRejectedValue(new Error('Request failed'));
    renderHeader(onLogout);

    fireEvent.click(screen.getByRole('button', { name: /Open sign-out confirmation/ }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign out' }),
    );

    expect(onLogout).toHaveBeenCalledOnce();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not sign out. Please try again.',
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
