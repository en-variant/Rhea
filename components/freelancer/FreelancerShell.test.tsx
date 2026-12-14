// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FreelancerShell } from './FreelancerShell';
import type { AuthUser } from '@/lib/auth';

const { routerReplace, routerRefresh, setUser } = vi.hoisted(() => ({
  routerReplace: vi.fn(),
  routerRefresh: vi.fn(),
  setUser: vi.fn(),
}));

let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;

vi.mock('next/navigation', () => ({
  usePathname: () => '/freelancer',
  useRouter: () => ({ replace: routerReplace, refresh: routerRefresh }),
}));

vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ authFetch: vi.fn(), setUser }),
}));

vi.mock('@/components/NotificationCenter', () => ({
  NotificationCenter: () => null,
}));

vi.mock('@/components/anim/ThreeBackdrop', () => ({
  ThreeBackdrop: () => null,
}));

const user: AuthUser = {
  id: 'freelancer-1',
  email: 'freelancer@example.test',
  name: 'Freelancer',
  role: 'freelancer',
};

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
  routerReplace.mockReset();
  routerRefresh.mockReset();
  setUser.mockReset();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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

describe('FreelancerShell navigation', () => {
  it('links to My proposals from freelancer navigation', () => {
    render(
      <FreelancerShell user={user}>
        <div>Workspace</div>
      </FreelancerShell>,
    );

    expect(screen.getByRole('link', { name: 'My proposals' })).toHaveAttribute(
      'href',
      '/freelancer/proposals',
    );
    expect(screen.getByRole('navigation', { name: 'Freelancer navigation' })).toContainElement(
      screen.getByRole('link', { name: 'My proposals' }),
    );
  });

  it('keeps account and sign out inside the desktop account dropdown', () => {
    render(<FreelancerShell user={user}><div>Workspace</div></FreelancerShell>);

    const menu = screen.getByRole('button', { name: 'Account menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: user.name })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument();

    fireEvent.click(menu);
    expect(menu).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: user.name })).toHaveAttribute('href', '/account');
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('dismisses the account dropdown on Escape and outside pointer press', () => {
    render(<FreelancerShell user={user}><div>Workspace</div></FreelancerShell>);
    const menu = screen.getByRole('button', { name: 'Account menu' });
    fireEvent.click(menu);
    fireEvent.keyDown(screen.getByRole('link', { name: user.name }), { key: 'Escape' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveFocus();
    fireEvent.click(menu);
    fireEvent.pointerDown(screen.getByText('Workspace'));
    expect(menu).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps account and sign-out available in the mobile navigation menu', () => {
    render(<FreelancerShell user={user}><div>Workspace</div></FreelancerShell>);
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    const navigation = screen.getByRole('navigation', { name: 'Mobile freelancer navigation' });
    expect(within(navigation).getByRole('link', { name: 'Account (Freelancer)' })).toHaveAttribute('href', '/account');
    fireEvent.click(within(navigation).getByRole('button', { name: 'Sign out' }));
    expect(screen.queryByRole('navigation', { name: 'Mobile freelancer navigation' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('opens the sign-out confirmation from the logo and stays when cancelled', () => {
    render(
      <FreelancerShell user={user}>
        <div>Workspace</div>
      </FreelancerShell>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open sign-out confirmation' }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Sign out of Freelancer demo?');
    expect(dialog).toHaveClass('freelancer-signout-dialog');
    expect(dialog.querySelector('div')).toHaveClass('bg-[#FAF6EC]');
    expect(setUser).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(setUser).not.toHaveBeenCalled();
    expect(routerReplace).not.toHaveBeenCalled();
  });

  it('closes the confirmation on Escape or backdrop click without logging out', () => {
    render(
      <FreelancerShell user={user}>
        <div>Workspace</div>
      </FreelancerShell>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    const dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { bubbles: false, cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open sign-out confirmation' }));
    fireEvent.click(screen.getByRole('dialog'));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(setUser).not.toHaveBeenCalled();
    expect(routerReplace).not.toHaveBeenCalled();
  });

  it('clears the Freelancer auth state and redirects home after confirmation', async () => {
    const guestUser = { ...user, guest: true };
    const storageKey = `rhea-freelancer-guest:${guestUser.id}`;
    sessionStorage.setItem(storageKey, 'guest demo data');
    render(
      <FreelancerShell user={guestUser}>
        <div>Workspace</div>
      </FreelancerShell>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open sign-out confirmation' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Sign out' }),
    );

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      expect(setUser).toHaveBeenCalledWith(null);
      expect(routerReplace).toHaveBeenCalledWith('/');
    });
    expect(sessionStorage.getItem(storageKey)).toBeNull();
    expect(routerRefresh).not.toHaveBeenCalled();
  });
});
