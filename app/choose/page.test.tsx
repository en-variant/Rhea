// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { AuthUser } from '@/lib/auth';

const {
  usePathnameMock,
  startTransitionMock,
  routerMock,
  loginMock,
  setUserMock,
  setAuthCheckedMock,
} = vi.hoisted(() => ({
  usePathnameMock: vi.fn(),
  startTransitionMock: vi.fn(),
  routerMock: { replace: vi.fn() },
  loginMock: vi.fn(),
  setUserMock: vi.fn(),
  setAuthCheckedMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: usePathnameMock,
  useRouter: () => routerMock,
}));

vi.mock('@/components/TransitionProvider', () => ({
  useWorkspaceTransition: () => startTransitionMock,
}));

vi.mock('@/components/PageTwoBackdrop', () => ({
  PageTwoBackdrop: () => null,
}));

vi.mock('@/components/LandingExperience', () => ({
  LandingExperience: (props: {
    onSuccess: (user: AuthUser) => void;
    onDemo?: (role: 'client') => void;
    entering?: boolean;
    demoLoading?: boolean;
  }) => (
    <div>
      <button
        type="button"
        disabled={props.entering}
        onClick={() =>
          props.onSuccess({
            id: 'client-1',
            email: 'client@bakery.co',
            name: 'Maya',
            role: 'client',
          })
        }
      >
        Simulate sign in
      </button>
      <button
        type="button"
        disabled={props.entering || props.demoLoading}
        onClick={() => props.onDemo?.('client')}
      >
        {props.demoLoading ? 'Opening demo…' : 'Try the demo'}
      </button>
      <span data-testid="entry-state">{String(props.entering)}</span>
    </div>
  ),
}));

vi.mock('@/lib/auth-client', () => ({
  continueAsGuest: loginMock,
}));

vi.mock('@/lib/store', () => ({
  useRheaStore: (selector: (state: {
    user: null;
    setUser: typeof setUserMock;
    setAuthChecked: typeof setAuthCheckedMock;
  }) => unknown) =>
    selector({
      user: null,
      setUser: setUserMock,
      setAuthChecked: setAuthCheckedMock,
    }),
}));

import ChoosePage from './page';

let originalFetch: typeof globalThis.fetch;

beforeEach(() => {
  usePathnameMock.mockReturnValue('/choose');
  loginMock.mockResolvedValue({
    id: 'demo-user',
    email: 'client@bakery.co',
    name: 'Maya',
    role: 'client',
  });
  originalFetch = globalThis.fetch;
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ user: null }),
  });
});

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  vi.clearAllMocks();
});

describe('ChoosePage transition recovery', () => {
  it('resets stale disabled states when the route returns to /choose', async () => {
    const { rerender } = render(<ChoosePage />);
    await screen.findByRole('button', { name: 'Simulate sign in' });

    fireEvent.click(screen.getByRole('button', { name: 'Simulate sign in' }));
    expect(screen.getByRole('button', { name: 'Try the demo' })).toBeDisabled();
    expect(startTransitionMock).toHaveBeenCalledOnce();

    usePathnameMock.mockReturnValue('/workspace');
    rerender(<ChoosePage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Try the demo' })).toBeEnabled(),
    );

    usePathnameMock.mockReturnValue('/choose');
    rerender(<ChoosePage />);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Try the demo' })).toBeEnabled(),
    );
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
  });

  it('resets flags when the browser restores the page from bfcache', async () => {
    render(<ChoosePage />);
    await screen.findByRole('button', { name: 'Simulate sign in' });

    fireEvent.click(screen.getByRole('button', { name: 'Simulate sign in' }));
    expect(screen.getByRole('button', { name: 'Try the demo' })).toBeDisabled();

    const pageShow = new Event('pageshow');
    Object.defineProperty(pageShow, 'persisted', { value: true });
    await act(async () => {
      window.dispatchEvent(pageShow);
    });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Try the demo' })).toBeEnabled(),
    );
  });

  it('blocks duplicate demo requests only while the request is pending', async () => {
    let finishLogin: ((user: AuthUser) => void) | undefined;
    loginMock.mockImplementation(
      () =>
        new Promise<AuthUser>((resolve) => {
          finishLogin = resolve;
        }),
    );
    render(<ChoosePage />);
    await screen.findByRole('button', { name: 'Try the demo' });

    fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));
    const pendingButton = screen.getByRole('button', { name: 'Opening demo…' });
    expect(pendingButton).toBeDisabled();
    fireEvent.click(pendingButton);
    expect(loginMock).toHaveBeenCalledOnce();

    await act(async () => {
      finishLogin?.({
        id: 'guest-1',
        email: 'guest@rhea.local',
        name: 'Guest (Client)',
        role: 'client',
        guest: true,
      });
    });

    await waitFor(() => expect(startTransitionMock).toHaveBeenCalledOnce());
    expect(screen.getByTestId('entry-state')).toHaveTextContent('true');
  });

  it('uses the client guest session for the demo', async () => {
    render(<ChoosePage />);
    await screen.findByRole('button', { name: 'Try the demo' });
    fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));

    await waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith('client'),
    );
  });

  it('routes freelancer sessions to the existing workspace without logging them out', async () => {
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: { id: 'freelancer-1', email: 'work@example.com', name: 'Rhea User', role: 'freelancer' },
        }),
      });

    render(<ChoosePage />);
    await waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith('/workspace');
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(setUserMock).toHaveBeenCalledWith({
      id: 'freelancer-1',
      email: 'work@example.com',
      name: 'Rhea User',
      role: 'freelancer',
    });
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });
});
