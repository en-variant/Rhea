// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import { InteractiveEffects } from '@/components/InteractiveEffects';
import { useRheaStore } from '@/lib/store';

beforeEach(() => {
  useRheaStore.setState(useRheaStore.getInitialState(), true);
  useRheaStore.getState().setUser({ id: 'client-1', name: 'Test client', email: 'client@example.com', role: 'client' });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(hover: hover) and (pointer: fine)' || query === '(prefers-reduced-motion: reduce)',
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
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
});

describe('project-specific sample requests', () => {
  it('types a sample progressively and updates the controlled request from input events', async () => {
    const callbacks: FrameRequestCallback[] = [];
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
    render(<StepPaste />);
    const request = screen.getByLabelText('Client project request') as HTMLTextAreaElement;
    const sample = 'Build a modern website quickly. It should have a menu and a contact form.';
    const start = 1000;
    vi.spyOn(performance, 'now').mockReturnValue(start);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    callbacks.length = 0;

    fireEvent.click(screen.getByRole('button', { name: 'Vague request' }));
    expect(request.value).toBe('');

    const firstFrame = callbacks.shift();
    if (!firstFrame) throw new Error('Expected the typewriter to schedule a frame.');
    act(() => firstFrame(start + 50));
    expect(request.value.length).toBeGreaterThan(0);
    expect(request.value.length).toBeLessThan(sample.length);

    const finalFrame = callbacks.shift();
    if (!finalFrame) throw new Error('Expected the typewriter to schedule its next frame.');
    act(() => finalFrame(start + 2000));
    await waitFor(() => expect(useRheaStore.getState().text).toBe(sample));
  });

  it('keeps branding selected for every branding sample and reviews branding requirements', async () => {
    render(<StepPaste />);
    const branding = screen.getByRole('radio', { name: 'Logo and branding' });
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Website' }), { key: 'ArrowRight' });
    const request = screen.getByLabelText('Client project request');
    for (const [label, phrase] of [
      ['Vague request', 'modern logo and branding'],
      ['Fairly clear branding', 'primary logo'],
      ["With negations ('no tagline')", 'no tagline'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(branding).toHaveAttribute('aria-checked', 'true');
      expect(useRheaStore.getState().projectType).toBe('branding');
      expect((request as HTMLTextAreaElement).value).toContain(phrase);
    }
    const review = screen.getByRole('button', { name: /Review my request/ });
    fireEvent.keyDown(review, { key: 'Enter' });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 950));
    });
    fireEvent.keyUp(review, { key: 'Enter' });
    await waitFor(() => expect(useRheaStore.getState().currentStep).toBe(2));
    const analysis = useRheaStore.getState().analysis;
    expect(analysis?.projectType).toBe('branding');
    expect(analysis?.items.some((item) => item.topicId === 'logo_variations')).toBe(true);
  });

  it('still offers the original website samples when switching back', () => {
    render(<StepPaste />);
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Website' }), { key: 'ArrowRight' });
    const website = screen.getByRole('radio', { name: 'Website' });
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Logo and branding' }), { key: 'ArrowLeft' });
    const request = screen.getByLabelText('Client project request');
    for (const [label, phrase] of [
      ['Vague request', 'Build a modern website quickly.'],
      ['Fairly clear website', '5-page website'],
      ["With negations ('no blog')", 'no blog'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(website).toHaveAttribute('aria-checked', 'true');
      expect(useRheaStore.getState().projectType).toBe('website');
      expect((request as HTMLTextAreaElement).value).toContain(phrase);
    }
  });
});

describe('stationary review actions', () => {
  it('uses the direction-aware fill on confirmed and missing cards only', () => {
    useRheaStore.getState().setText('Build a website with a menu and a contact form.');
    useRheaStore.getState().runAnalysis();
    const analysis = useRheaStore.getState().analysis!;
    const expectedConfirmed = analysis.items.filter((item) => item.label === 'confirmed').length;
    const expectedMissing = analysis.items.filter((item) => item.label === 'missing').length;
    const { container } = render(<StepReview />);
    const cards = [...container.querySelectorAll<HTMLElement>('.hfc')];

    expect(cards.filter((card) => card.style.getPropertyValue('--hfc-fill') === '#1f4d3a')).toHaveLength(expectedConfirmed);
    expect(cards.filter((card) => card.style.getPropertyValue('--hfc-fill') === '#9f3b2a')).toHaveLength(expectedMissing);
    expect(cards).toHaveLength(expectedConfirmed + expectedMissing);
    expect(cards.every((card) => card.style.getPropertyValue('--hfc-ink') === '#fdf8ec')).toBe(true);
    expect(cards.every((card) => card.style.getPropertyValue('--hfc-pad') === '16px')).toBe(true);
  });

  it('skips delegated pointer and press effects while retaining navigation', () => {
    useRheaStore.getState().setText('Build a website.');
    useRheaStore.getState().runAnalysis();
    render(<><InteractiveEffects /><StepReview /></>);
    const edit = screen.getByRole('button', { name: 'Edit request' });
    const decide = screen.getByRole('button', { name: 'Ask me the right questions' });

    for (const button of [edit, decide]) {
      expect(button).toHaveAttribute('data-interactive-motion-surface');
      fireEvent.pointerOver(button);
      fireEvent.pointerDown(button);
      fireEvent.pointerUp(button);
      for (const attribute of ['kind', 'hover', 'pressed', 'clicked']) {
        expect(button).not.toHaveAttribute('data-interactive-' + attribute);
      }
      fireEvent.pointerOut(button);
    }

    fireEvent.click(decide);
    expect(useRheaStore.getState().currentStep).toBe(3);
    expect(decide).not.toHaveAttribute('data-interactive-clicked');
    fireEvent.click(edit);
    expect(useRheaStore.getState().currentStep).toBe(1);
    expect(edit).not.toHaveAttribute('data-interactive-clicked');
  });
});
