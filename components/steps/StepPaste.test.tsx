// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StepPaste } from './StepPaste';
import { useRheaStore } from '@/lib/store';

const { toPng } = vi.hoisted(() => ({ toPng: vi.fn() }));

vi.mock('html-to-image', () => ({ toPng }));
vi.mock('@/components/PaperCrumple', () => ({ default: () => null }));

beforeEach(() => {
  useRheaStore.setState(useRheaStore.getInitialState(), true);
  useRheaStore.getState().setUser({
    id: 'client-1',
    name: 'Test client',
    email: 'client@example.com',
    role: 'client',
  });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }));
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
  toPng.mockReset();
  toPng.mockResolvedValue('data:image/png;base64,old-content');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
});

describe('StepPaste project type transition', () => {
  it('snapshots only the content region before switching project types', async () => {
    let textAtSnapshot = '';
    let containsToggle = true;
    toPng.mockImplementation(async (host: HTMLElement) => {
      textAtSnapshot = host.textContent ?? '';
      containsToggle = Boolean(host.querySelector('[role="radiogroup"]'));
      return 'data:image/png;base64,old-content';
    });

    render(<StepPaste />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Website' }), { key: 'ArrowRight' });

    expect(screen.getByRole('radio', { name: 'Logo and branding' })).toBeChecked();
    expect(useRheaStore.getState().projectType).toBe('website');

    await waitFor(() => {
      expect(useRheaStore.getState().projectType).toBe('branding');
    });

    expect(toPng).toHaveBeenCalledOnce();
    expect(containsToggle).toBe(false);
    expect(textAtSnapshot).toContain('Fairly clear website');
    expect(textAtSnapshot).not.toContain('Fairly clear branding');
    expect(screen.getByRole('button', { name: 'Fairly clear branding' })).toBeInTheDocument();
  });

  it('does not start a transition when the selected type cannot move further left', () => {
    render(<StepPaste />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Website' }), { key: 'ArrowLeft' });

    expect(toPng).not.toHaveBeenCalled();
    expect(useRheaStore.getState().projectType).toBe('website');
  });

  it('does not submit when Enter is pressed in the request textarea', () => {
    render(<StepPaste />);
    const request = screen.getByLabelText('Client project request');

    fireEvent.keyDown(request, { key: 'Enter' });
    fireEvent.keyUp(request, { key: 'Enter' });

    expect(useRheaStore.getState().currentStep).toBe(1);
  });
});
