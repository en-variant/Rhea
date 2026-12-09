// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { DecisionPuzzleTeaser } from '@/components/steps/DecisionPuzzleTeaser';
import { StepBrief } from '@/components/steps/StepBrief';
import { useRheaStore } from '@/lib/store';

vi.mock('@/components/anim/ThreeDecisionOrb', () => ({ ThreeDecisionOrb: () => null }));
vi.mock('@/components/stage/YourSiteSoFar', () => ({ YourSiteSoFar: () => null }));

beforeEach(() => {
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
  it('acknowledges successful copying without changing the Copy brief label', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderBrief();
    const button = screen.getByRole('button', { name: 'Copy brief' });
    fireEvent.click(button);
    await waitFor(() => expect(button.querySelector('.lucide-circle-check')).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledOnce();
    expect(await screen.findByText(/Brief copied as clean Markdown/)).toBeInTheDocument();
  });

  it('starts a real JSON download and keeps the toolbar label stable', async () => {
    const create = vi.fn().mockReturnValue('blob:brief');
    const revoke = vi.fn();
    vi.stubGlobal('URL', class extends URL { static createObjectURL = create; static revokeObjectURL = revoke; });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    renderBrief();
    const button = screen.getByRole('button', { name: 'Download .json' });
    fireEvent.click(button);
    expect(create).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith('blob:brief');
    expect(button).toHaveAccessibleName('Download .json');
    const arrow = button.querySelector('.rhea-download-arrow');
    expect(arrow).toBeInTheDocument();
    fireEvent.click(button);
    expect(button.querySelector('.rhea-download-arrow')).not.toBe(arrow);
    expect(click).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('JSON download started.')).toBeInTheDocument();
  });

  it('shows the Copy link check only after the clipboard resolves', async () => {
    let finish!: () => void;
    const writeText = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    renderBrief();
    const button = screen.getByRole('button', { name: 'Copy link' });
    fireEvent.click(button);
    expect(button.querySelector('.lucide-circle-check')).not.toBeInTheDocument();
    finish();
    await waitFor(() => expect(button.querySelector('.lucide-circle-check')).toBeInTheDocument());
    expect(button).toHaveAccessibleName('Copy link');
  });

  it('shows a warning rather than a success check when copying fails', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    renderBrief();
    const button = screen.getByRole('button', { name: 'Copy link' });
    fireEvent.click(button);
    const message = await screen.findByText(/Clipboard permission was blocked/);
    expect(message.parentElement?.querySelector('.lucide-triangle-alert')).toBeInTheDocument();
    expect(message.parentElement?.querySelector('.lucide-circle-check')).not.toBeInTheDocument();
    expect(button.querySelector('.lucide-copy')).toBeInTheDocument();
  });
});
