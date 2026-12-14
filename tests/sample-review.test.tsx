// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StepPaste } from '@/components/steps/StepPaste';
import { StepReview } from '@/components/steps/StepReview';
import { LoadingProvider } from '@/components/LoadingProvider';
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
    const branding = screen.getByRole('button', { name: 'Logo and branding' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Website' }), { key: 'ArrowRight' });
    await screen.findByRole('button', { name: 'Fairly clear branding' });
    const request = screen.getByLabelText('Client project request');
    for (const [label, phrase] of [
      ['Vague request', 'modern logo and branding'],
      ['Fairly clear branding', 'primary logo'],
      ["With negations ('no tagline')", 'no tagline'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(branding).toHaveAttribute('aria-pressed', 'true');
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

  it('still offers the original website samples when switching back', async () => {
    render(<StepPaste />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Website' }), { key: 'ArrowRight' });
    const website = screen.getByRole('button', { name: 'Website' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Logo and branding' }), { key: 'ArrowLeft' });
    await screen.findByRole('button', { name: 'Fairly clear website' });
    const request = screen.getByLabelText('Client project request');
    for (const [label, phrase] of [
      ['Vague request', 'Build a modern website quickly.'],
      ['Fairly clear website', '5-page website'],
      ["With negations ('no blog')", 'no blog'],
    ]) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(website).toHaveAttribute('aria-pressed', 'true');
      expect(useRheaStore.getState().projectType).toBe('website');
      expect((request as HTMLTextAreaElement).value).toContain(phrase);
    }
  });
});

describe('stationary review actions', () => {
  it('uses status-specific hover fills and dark ink on every review card', () => {
    useRheaStore.getState().setText('Build a modern website quickly. It should have a menu and a contact form.');
    useRheaStore.getState().runAnalysis();
    const analysis = useRheaStore.getState().analysis!;
    const { container } = render(
      <LoadingProvider>
        <StepReview />
      </LoadingProvider>,
    );
    const cards = [...container.querySelectorAll<HTMLElement>('.hfc')];

    expect(screen.getByRole('heading', { name: /Confirmed by your words/ })).toBeInTheDocument();
    expect(cards).toHaveLength(analysis.items.length);
    expect(cards.every((card) => card.style.getPropertyValue('--hfc-ink') === '#14352A')).toBe(true);
    expect(cards.every((card) => card.style.getPropertyValue('--hfc-pad') === '16px')).toBe(true);

    const expectedHoverStyles = {
      confirmed: {
        fill: 'rgba(31,77,58,0.12)',
        card: ['bg-[#1F4D3A]/12', 'border-[#1F4D3A]/65', 'hover:bg-[#1F4D3A]/12', 'hover:border-[#1F4D3A]/65'],
        quote: ['bg-[#F7F1E3]', 'border-[#1F4D3A]/30', 'group-hover:bg-[#F7F1E3]', 'group-hover:border-[#1F4D3A]/30'],
      },
      unclear: {
        fill: 'rgba(254,240,138,0.75)',
        card: ['bg-[#FEF08A]/75', 'border-[#D9A441]', 'hover:bg-[#FEF08A]/75', 'hover:border-[#D9A441]'],
        quote: ['bg-[#F7F1E3]', 'border-[#D9A441]/50', 'group-hover:bg-[#F7F1E3]', 'group-hover:border-[#D9A441]/50'],
      },
      missing: {
        fill: 'rgba(255,111,89,0.15)',
        card: ['bg-[#FF6F59]/15', 'border-[#FF6F59]', 'hover:bg-[#FF6F59]/15', 'hover:border-[#FF6F59]'],
        quote: ['bg-[#F7F1E3]', 'border-[#FF6F59]/40', 'group-hover:bg-[#F7F1E3]', 'group-hover:border-[#FF6F59]/40'],
      },
    } as const;

    for (const [label, expected] of Object.entries(expectedHoverStyles)) {
      const item = analysis.items.find((analysisItem) => analysisItem.label === label);
      if (!item) throw new Error(`Expected a ${label} review item in the sample analysis.`);

      act(() => useRheaStore.getState().setHoveredItemId(item.id));
      const card = container.querySelector<HTMLElement>(`#review-card-${item.id}`);
      if (!card) throw new Error(`Expected the ${label} review card to be rendered.`);
      expect(card.style.getPropertyValue('--hfc-fill')).toBe(expected.fill);
      expect(card).toHaveClass(...expected.card, 'text-[#14352A]', 'motion-reduce:transition-none');

      if (item.quote) {
        const quote = card.querySelector('[data-review-quote]');
        if (!quote) throw new Error(`Expected the ${label} review card to include its quote.`);
        expect(quote).toHaveAttribute('data-review-quote', label);
        expect(quote).toHaveClass(...expected.quote, 'text-[#14352A]');
      }
    }

    const confirmedFlag = container.querySelector<HTMLButtonElement>('[data-status-flag="confirmed"]');
    if (!confirmedFlag) throw new Error('Expected the confirmed status flag to be rendered.');
    expect(confirmedFlag).toHaveStyle({ color: '#14352A' });
    expect(confirmedFlag).toHaveClass(
      'shrink-0',
      'whitespace-nowrap',
      'bg-[#1F4D3A]/12',
      'border-[#1F4D3A]/70',
      'text-[#14352A]',
      'group-hover:bg-[#1F4D3A]/18',
      'group-hover:border-[#1F4D3A]',
    );
    const unclearFlag = container.querySelector<HTMLButtonElement>('[data-status-flag="tbc"]');
    if (!unclearFlag) throw new Error('Expected the to-be-confirmed status flag to be rendered.');
    expect(unclearFlag).toHaveClass('shrink-0', 'whitespace-nowrap', 'no-underline');

    const linkedItem = analysis.items.find((item) => item.quote);
    if (!linkedItem) throw new Error('Expected the sample request to include a quoted item.');
    const linkedCard = container.querySelector<HTMLElement>(`#review-card-${linkedItem.id}`);
    if (!linkedCard) throw new Error('Expected the linked review card to be rendered.');
    fireEvent.pointerEnter(linkedCard, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    expect(linkedCard).toHaveAttribute('data-state', 'open');
  });

  it('skips delegated pointer and press effects while retaining navigation', async () => {
    useRheaStore.getState().setText('Build a website.');
    useRheaStore.getState().runAnalysis();
    render(
      <LoadingProvider>
        <InteractiveEffects />
        <StepReview />
      </LoadingProvider>,
    );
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
    expect(decide).toBeDisabled();
    await waitFor(() => expect(useRheaStore.getState().currentStep).toBe(3), { timeout: 1000 });
    expect(decide).not.toHaveAttribute('data-interactive-clicked');
    fireEvent.click(edit);
    expect(edit).toBeDisabled();
    await waitFor(() => expect(useRheaStore.getState().currentStep).toBe(1), { timeout: 1000 });
    expect(edit).not.toHaveAttribute('data-interactive-clicked');
  });
});
