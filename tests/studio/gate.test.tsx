// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
const replaceMock = vi.fn();
let pathname = '/studio/gate';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ user: null, loading: false, authFetch: vi.fn(), setUser: vi.fn() }),
}));

import { DesignGate } from '@/components/studio/DesignGate';
import { StepBrief } from '@/components/steps/StepBrief';
import { useRheaStore } from '@/lib/store';
import { STUDIO_LEVEL_KEY } from '@/lib/studio/level';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';

describe('Spec 4 A: Design gate, skip, and knowledge level', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    pushMock.mockReset();
    replaceMock.mockReset();
    pathname = '/studio/gate';
    window.localStorage.clear();
    useDesignStore.getState().clearAll();
    useRheaStore.setState({
      designSkipped: false,
      boardLog: [],
      answers: [],
      analysis: { text: 'Cafe site', projectType: 'website', items: [] },
      currentStep: 3,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('supports keyboard radio selection and shows the launch state before navigating', () => {
    vi.useFakeTimers();
    render(<DesignGate />);

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0].getAttribute('aria-checked')).toBe('true');
    expect(radios[0].className).toContain('bg-[#1A3C2B]');
    expect(radios[0].querySelector('svg')).not.toBeNull();

    fireEvent.keyDown(radios[0], { key: 'ArrowDown' });
    expect(radios[1].getAttribute('aria-checked')).toBe('true');
    expect(radios[0].className).toContain('hover:border-[#1A3C2B]/50');
    expect(radios[0].className).toContain('focus-visible:ring-2');
    expect(radios[0].querySelector('svg')).toBeNull();
    expect(radios[1].className).toContain('border-[#1A3C2B]');
    expect(radios[1].className).toContain('bg-[#1A3C2B]');
    expect(radios[1].querySelector('svg')).not.toBeNull();
    expect(
      screen.getByText('A short tour of the main parts.').className,
    ).toContain('text-[#DCE5DF]');

    fireEvent.click(screen.getByRole('button', { name: 'Start designing' }));
    expect(
      screen.getByRole('button', { name: 'Opening canvas...' }),
    ).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(520);
    });
    expect(window.localStorage.getItem(STUDIO_LEVEL_KEY)).toBe('basic');
    expect(pushMock).toHaveBeenCalledWith('/studio');
  });

  it('clears a pending action and unlocks both buttons when re-entering the gate', () => {
    vi.useFakeTimers();
    const view = render(<DesignGate />);

    fireEvent.click(screen.getByRole('button', { name: 'Start designing' }));
    expect(
      screen.getByRole('button', { name: 'Opening canvas...' }),
    ).toBeTruthy();

    pathname = '/workspace';
    view.rerender(<DesignGate />);
    pathname = '/studio/gate';
    view.rerender(<DesignGate />);

    expect(screen.getByRole('button', { name: 'Start designing' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Skip this part' })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(520);
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('Skip this part logs decision, sets designSkipped, preserves saved design, and shows Brief wording', () => {
    vi.useFakeTimers();
    render(<DesignGate />);
    fireEvent.click(screen.getByRole('button', { name: 'Skip this part' }));
    expect(screen.getByRole('button', { name: 'Skipping...' })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(420);
    });

    const rheaState = useRheaStore.getState();
    expect(rheaState.designSkipped).toBe(true);
    expect(
      rheaState.boardLog.some(
        (e) => e.topicId === 'design' && e.note === 'skipped',
      ),
    ).toBe(true);
    expect(pushMock).toHaveBeenCalledWith('/workspace');

    cleanup();
    render(<StepBrief />);
    expect(
      screen.getByText(
        'The client skipped this part. Your freelancer will propose a look.',
      ),
    ).toBeTruthy();
  });

  it('Decide later navigates to Brief without setting designSkipped', () => {
    vi.useFakeTimers();
    render(<DesignGate />);
    const decideLater = screen.getByRole('button', {
      name: 'Decide later from the brief page',
    });

    fireEvent.click(decideLater);
    expect(decideLater.getAttribute('aria-busy')).toBe('true');
    expect(
      decideLater.querySelector('.decide-later-link__highlight'),
    ).not.toBeNull();
    expect(
      decideLater.querySelector(
        '.decide-later-link__character--animating',
      ),
    ).not.toBeNull();
    expect(useRheaStore.getState().designSkipped).toBe(false);
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(419);
    });
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(pushMock).toHaveBeenCalledWith('/workspace');
  });

  it('bypasses gate and shows Edit my design when a design is already saved', () => {
    const doc = seedFromAnswers(null, []);
    doc.savedAt = new Date().toISOString();
    useDesignStore.setState({ doc });

    render(<DesignGate />);
    expect(replaceMock).toHaveBeenCalledWith('/studio');

    cleanup();
    render(<StepBrief />);
    expect(screen.getByRole('link', { name: /edit my design/i })).toBeTruthy();
  });
});
