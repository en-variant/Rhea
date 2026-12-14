// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { DecisionPuzzleTeaser } from '@/components/steps/DecisionPuzzleTeaser';
import { StepBrief } from '@/components/steps/StepBrief';
import { useRheaStore } from '@/lib/store';

const pushMock = vi.hoisted(() => vi.fn());

vi.mock('@/components/anim/ThreeDecisionOrb', () => ({ ThreeDecisionOrb: () => null }));
vi.mock('@/components/stage/YourSiteSoFar', () => ({ YourSiteSoFar: () => null }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  pushMock.mockReset();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
  useRheaStore.getState().setUser({ id: 'client-1', name: 'Client', email: 'client@example.com', role: 'client' });
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false, media: query, onchange: null, addEventListener: () => undefined,
    removeEventListener: () => undefined, addListener: () => undefined,
    removeListener: () => undefined, dispatchEvent: () => false,
  }));
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.querySelector('button')?.focus();
  } });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', { configurable: true, value: function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  } });
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  Reflect.deleteProperty(navigator, 'clipboard');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
});

describe('Round 3 decision puzzle concept preview', () => {
  it('opens a clearly labelled illustrative board, without editing current answers', () => {
    render(<DecisionPuzzleTeaser />);
    const trigger = screen.getByRole('button', { name: /Decision Puzzle Board/ });
    const before = useRheaStore.getState().answers;
    fireEvent.click(trigger);
    const modal = screen.getByRole('dialog', { name: 'Decision Puzzle Board' });
    expect(within(modal).getByText('Round 3')).toBeInTheDocument();
    expect(within(modal).getByText(/Concept preview only/)).toBeInTheDocument();
    expect(within(modal).getByRole('img')).toHaveAccessibleName(/timeline partially fitted and budget missing/);
    fireEvent.click(within(modal).getByRole('button', { name: /Continue deciding/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(useRheaStore.getState().answers).toBe(before);
  });

  it('closes through Escape without passing it to the underlying preview and can reopen', () => {
    render(<DecisionPuzzleTeaser />);
    const trigger = screen.getByRole('button', { name: /Decision Puzzle Board/ });
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog');
    const handler = vi.fn();
    window.addEventListener('keydown', handler);
    try {
      fireEvent.keyDown(within(dialog).getByRole('button', { name: 'Close Decision Puzzle Board' }), { key: 'Escape' });
      expect(handler).not.toHaveBeenCalled();
      fireEvent(dialog, new Event('cancel', { cancelable: true }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
      fireEvent.click(trigger);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    } finally {
      window.removeEventListener('keydown', handler);
    }
  });
});

function renderBrief() {
  useRheaStore.getState().setText('Build a website with a contact form.');
  useRheaStore.getState().runAnalysis();
  useRheaStore.getState().setCurrentStep(4);
  return render(<StepBrief />);
}

describe('Brief feedback', () => {
  it('animates Brief navigation before continuing and respects the action order', () => {
    vi.useFakeTimers();
    renderBrief();

    const designLink = screen.getByRole('link', { name: /Design your layout/ });
    fireEvent.click(designLink);
    expect(designLink).toHaveAttribute('aria-busy', 'true');
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(479);
    });
    expect(pushMock).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(pushMock).toHaveBeenCalledWith('/studio/gate');

    const backButton = screen.getByRole('button', { name: 'Back to review' });
    fireEvent.click(backButton);
    expect(useRheaStore.getState().currentStep).toBe(4);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(useRheaStore.getState().currentStep).toBe(2);
  });

  it('shows the five handoff actions without obsolete question formats', () => {
    renderBrief();

    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy brief' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download .md' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Email' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chat' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'List' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy questions' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download .json' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download .docx' })).toBeInTheDocument();
    expect(screen.queryByText(/Copy open questions:/)).not.toBeInTheDocument();

    for (const name of ['Copy link', 'Copy brief', 'Download .md', 'Download .docx', 'Download .json']) {
      const button = screen.getByRole('button', { name });
      expect(button).toHaveClass('h-10', 'shrink-0', 'whitespace-nowrap', 'rounded-xl');
      expect(button).toHaveClass('focus-visible:ring-2');
    }
  });

  it('copies the formatted brief with an animated check state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderBrief();
    const button = screen.getByRole('button', { name: 'Copy brief' });
    fireEvent.click(button);
    await waitFor(() => expect(button.querySelector('.lucide-check')).toBeInTheDocument());
    expect(button).toHaveAccessibleName('Brief copied');
    expect(writeText).toHaveBeenCalledOnce();
    expect(writeText.mock.calls[0][0]).toContain('# Project Brief');
    expect(await screen.findByText('Brief copied as clean Markdown.')).toBeInTheDocument();
  }, 15_000);

  it('shows the Copy link stamp only after the clipboard resolves', async () => {
    let finish!: () => void;
    const writeText = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderBrief();
    const button = screen.getByRole('button', { name: 'Copy link' });
    fireEvent.click(button);
    expect(button.querySelector('.lucide-check')).not.toBeInTheDocument();
    finish();
    await waitFor(() => expect(button.querySelector('.lucide-check')).toBeInTheDocument());
    expect(button).toHaveAccessibleName('Link copied!');
    expect(await screen.findByText('Ready to paste')).toBeInTheDocument();
    expect(await screen.findByText('Share link copied—this URL contains the request text.')).toBeInTheDocument();
  });

  it('shows a warning rather than a success check when copying fails', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    renderBrief();
    const button = screen.getByRole('button', { name: 'Copy link' });
    fireEvent.click(button);
    const message = await screen.findByText(/Clipboard permission was blocked/);
    expect(message.parentElement?.querySelector('.lucide-triangle-alert')).toBeInTheDocument();
    expect(message.parentElement?.querySelector('.lucide-check')).not.toBeInTheDocument();
    expect(button.querySelector('.lucide-link-2')).toBeInTheDocument();
  });

  it('starts a real Markdown download with the same save feedback', async () => {
    const create = vi.fn().mockReturnValue('blob:markdown');
    const revoke = vi.fn();
    vi.stubGlobal('URL', class extends URL { static createObjectURL = create; static revokeObjectURL = revoke; });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    renderBrief();
    const button = screen.getByRole('button', { name: 'Download .md' });
    fireEvent.click(button);
    expect(create).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith('blob:markdown');
    expect(button).toHaveAccessibleName('Saved!');
    expect(await screen.findByText(/Downloading rhea-website-brief\.md/)).toBeInTheDocument();
  });
});
