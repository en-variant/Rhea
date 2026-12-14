// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

import { BriefPackCard } from './BriefPackCard';
import { useRheaStore } from '@/lib/store';
import { useDesignStore } from '@/lib/studio/store';

describe('BriefPackCard animated actions', () => {
  beforeEach(() => {
    pushMock.mockReset();
    useRheaStore.setState(useRheaStore.getInitialState(), true);
    useDesignStore.getState().clearAll();
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useRheaStore.setState(useRheaStore.getInitialState(), true);
    useDesignStore.getState().clearAll();
  });

  it('animates the external-link icon before opening the print view', () => {
    vi.useFakeTimers();
    render(<BriefPackCard />);

    const openLink = screen.getByRole('link', { name: 'Open' });
    fireEvent.click(openLink);
    expect(openLink).toHaveAttribute('aria-busy', 'true');
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(379);
    });
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(pushMock).toHaveBeenCalledWith('/brief/local/print');
  });

  it('flies the rocket before routing to freelancer discovery', async () => {
    vi.useFakeTimers();
    render(<BriefPackCard />);

    const sendButton = screen.getByRole('button', { name: 'Send to a freelancer' });
    fireEvent.click(sendButton);
    expect(sendButton.querySelector('.animate-brief-rocket-flight')).not.toBeNull();
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(759);
    });
    expect(pushMock).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(1);
      await Promise.resolve();
    });
    expect(pushMock).toHaveBeenCalledWith('/freelancers');
    expect(sendButton).toHaveAccessibleName('Send to a freelancer');
    expect(sendButton).toBeEnabled();
    expect(screen.queryByText('Sent!')).not.toBeInTheDocument();
  });
});
