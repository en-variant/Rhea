// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AppHeader } from './AppHeader';
import type { AuthUser } from '@/lib/auth';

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

function renderHeader(
  onLogout: () => Promise<void>,
  options: { user?: AuthUser; canReset?: boolean; onReset?: () => void } = {},
) {
  return render(
    <AppHeader
      user={options.user ?? { id: 'user-1', name: 'Rhea User', email: 'user@example.com', role: 'freelancer' }}
      currentStep={1}
      hasAnalysis={false}
      canReset={options.canReset ?? false}
      onSelectStep={vi.fn()}
      onReset={options.onReset ?? vi.fn()}
      onLogout={onLogout}
    />,
  );
}

function openMenu() {
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  return screen.getByRole('menu', { name: 'Account and page actions' });
}

describe('AppHeader sign-out confirmation', () => {
  it('keeps logged-in actions accessible without showing guest account links', () => {
    renderHeader(vi.fn().mockResolvedValue(undefined));

    const trigger = screen.getByRole('button', { name: 'Menu' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    const menu = openMenu();
    expect(within(menu).getByRole('menuitem', { name: 'Account: Rhea User, freelancer' })).toHaveAttribute('href', '/account');
    expect(within(menu).getByRole('menuitem', { name: 'Preferences' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: 'Sign in' })).not.toBeInTheDocument();
    expect(within(menu).queryByRole('menuitem', { name: 'Create account' })).not.toBeInTheDocument();
  });

  it('shows guest actions and invokes the new-request handler', () => {
    const onReset = vi.fn();
    renderHeader(vi.fn().mockResolvedValue(undefined), {
      user: { id: 'guest-1', name: 'Guest', email: '', role: 'client', guest: true },
      canReset: true,
      onReset,
    });

    const menu = openMenu();
    expect(within(menu).getByRole('menuitem', { name: 'Guest account' })).toHaveAttribute('aria-disabled', 'true');
    expect(within(menu).getByRole('menuitem', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(within(menu).getByRole('menuitem', { name: 'Create account' })).toHaveAttribute('href', '/register');
    expect(within(menu).getByRole('menuitem', { name: 'New request' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: 'Exit guest' })).toBeInTheDocument();

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'New request' }));
    expect(onReset).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('renders each guest menu action once in the requested order', () => {
    renderHeader(vi.fn().mockResolvedValue(undefined), {
      user: { id: 'guest-1', name: 'Guest', email: '', role: 'client', guest: true },
    });

    const menu = openMenu();
    const labels = within(menu)
      .getAllByRole('menuitem')
      .map((item) => item.textContent?.replace(/\s+/g, ' ').trim());

    expect(menu).toHaveClass('bg-cream');
    expect(labels).toEqual([
      'Guest account',
      'Find freelancers',
      'Inbox & chat',
      'Sign in',
      'Create account',
      'Preferences',
      'Exit guest',
    ]);
  });

  it('confirms guest exit before invoking the logout handler', async () => {
    const onLogout = vi.fn().mockResolvedValue(undefined);
    renderHeader(onLogout, {
      user: { id: 'guest-1', name: 'Guest', email: '', role: 'client', guest: true },
    });

    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Exit guest' }));
    expect(screen.getByRole('heading', { name: 'Are you sure you want to exit guest mode?' })).toBeInTheDocument();
    expect(onLogout).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Exit guest' }));
    await waitFor(() => expect(onLogout).toHaveBeenCalledOnce());
  });

  it('expands preferences inline and closes the menu on outside click or Escape', () => {
    renderHeader(vi.fn().mockResolvedValue(undefined));

    const menu = openMenu();
    const preferences = within(menu).getByRole('menuitem', { name: 'Preferences' });
    fireEvent.click(preferences);
    expect(preferences).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu).getByRole('switch', { name: 'AI questions' })).toBeDisabled();

    const trigger = screen.getByRole('button', { name: 'Menu' });
    fireEvent.click(trigger);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    const reopenedMenu = openMenu();
    expect(within(reopenedMenu).getByRole('menuitem', { name: 'Preferences' })).toHaveAttribute('aria-expanded', 'false');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    openMenu();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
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

    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Sign out' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(onLogout).not.toHaveBeenCalled();
  });

  it('closes on Escape without signing out', async () => {
    const onLogout = vi.fn().mockResolvedValue(undefined);
    renderHeader(onLogout);

    fireEvent.click(within(openMenu()).getByRole('menuitem', { name: 'Sign out' }));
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
