// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import { InteractiveEffects } from '@/components/InteractiveEffects';
import { useRheaStore } from '@/lib/store';

beforeEach(() => {
  useRheaStore.setState(useRheaStore.getInitialState(), true);
  useRheaStore.getState().setUser({ id: 'client-1', name: 'Test client', email: 'client@example.com', role: 'client' });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(hover: hover) and (pointer: fine)',
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
});

describe('project-specific sample requests', () => {
  it('keeps branding selected for every branding sample and reviews branding requirements', async () => {
    render(<StepPaste />);
    const branding = screen.getByRole('radio', { name: 'Logo and branding' });
    fireEvent.click(branding);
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
    fireEvent.click(screen.getByRole('button', { name: 'Review my request' }));
    await waitFor(() => expect(useRheaStore.getState().currentStep).toBe(2));
    const analysis = useRheaStore.getState().analysis;
    expect(analysis?.projectType).toBe('branding');
    expect(analysis?.items.some((item) => item.topicId === 'logo_variations')).toBe(true);
  });

  it('still offers the original website samples when switching back', () => {
    render(<StepPaste />);
    fireEvent.click(screen.getByRole('radio', { name: 'Logo and branding' }));
    const website = screen.getByRole('radio', { name: 'Website' });
    fireEvent.click(website);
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
