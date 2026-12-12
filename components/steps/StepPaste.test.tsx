// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StepPaste } from './StepPaste';
import { useRheaStore } from '@/lib/store';

const { getFontEmbedCSS, toPng } = vi.hoisted(() => ({
  getFontEmbedCSS: vi.fn(),
  toPng: vi.fn(),
}));

vi.mock('html-to-image', () => ({ getFontEmbedCSS, toPng }));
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
  getFontEmbedCSS.mockReset();
  getFontEmbedCSS.mockResolvedValue('');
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
      containsToggle = Boolean(host.querySelector('[data-project-type-toggle]'));
      return 'data:image/png;base64,old-content';
    });

    render(<StepPaste />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Website' }), { key: 'ArrowRight' });

    expect(screen.getByRole('button', { name: 'Logo and branding' })).toHaveAttribute('aria-pressed', 'true');
    expect(useRheaStore.getState().projectType).toBe('website');

    await waitFor(() => {
      expect(useRheaStore.getState().projectType).toBe('branding');
    });

    expect(toPng).toHaveBeenCalledOnce();
    expect(containsToggle).toBe(false);
    expect(textAtSnapshot).toContain('Fairly clear website');
    expect(textAtSnapshot).not.toContain('Fairly clear branding');
    expect(await screen.findByRole('button', { name: 'Fairly clear branding' })).toBeInTheDocument();
  });

  it('does not start a transition when the selected type cannot move further left', () => {
    render(<StepPaste />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Website' }), { key: 'ArrowLeft' });

    expect(toPng).not.toHaveBeenCalled();
    expect(useRheaStore.getState().projectType).toBe('website');
  });

  it('switches back and forth while keeping the active option and samples in sync', async () => {
    render(<StepPaste />);
    const website = screen.getByRole('button', { name: 'Website' });
    const branding = screen.getByRole('button', { name: 'Logo and branding' });

    fireEvent.click(branding);
    expect(branding).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(useRheaStore.getState().projectType).toBe('branding'));
    await screen.findByRole('button', { name: 'Fairly clear branding' });

    fireEvent.click(website);
    expect(website).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => expect(useRheaStore.getState().projectType).toBe('website'));
    await screen.findByRole('button', { name: 'Fairly clear website' });
  });

  it('does not submit when Enter is pressed in the request textarea', () => {
    render(<StepPaste />);
    const request = screen.getByLabelText('Client project request');

    fireEvent.keyDown(request, { key: 'Enter' });
    fireEvent.keyUp(request, { key: 'Enter' });

    expect(useRheaStore.getState().currentStep).toBe(1);
  });
});
