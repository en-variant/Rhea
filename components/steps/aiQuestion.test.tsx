// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { analyze } from '@/lib/engine';
import { aiRequestHash } from '@/lib/ai/requestHash';
import { useRheaStore } from '@/lib/store';
import type { Question } from '@/lib/schemas';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock('@/components/stage/OptionStage', () => ({
  OptionStage: ({ topic, onChooseOption }: { topic: { options: Array<{ id: string; title: string }> }; onChooseOption: (option: { id: string; title: string }) => void }) => (
    <div>{topic.options.map((option) => <button key={option.id} onClick={() => onChooseOption(option)}>{`Choose ${option.id}`}</button>)}</div>
  ),
}));
import { StepDecide } from './StepDecide';

const aiQuestion: Question = {
  itemId: 'ai-order-method', topicId: 'ai-order-method', topic: 'Order method', text: 'How should customers place an order?',
  whyItMatters: 'This shapes the order flow.', origin: 'ai', basis: { quote: 'celebration cakes' }, options: [
    { id: 'A', title: 'Inquiry form', time: 'Usually similar', work: 'A simple form.', cost: 'Usually similar', effort: 1, hoursVerified: false, aiDrafted: true, preview: { component: 'form', props: { variant: 'inquiry' } } },
    { id: 'B', title: 'Online checkout', time: 'Usually longer', work: 'A checkout flow.', cost: 'Usually longer', effort: 2, hoursVerified: false, aiDrafted: true, preview: { component: 'shop', props: { variant: 'checkout' } } },
  ],
};

function prepare() {
  const text = 'My bakery makes celebration cakes.';
  const analysis = analyze(text, 'website');
  useRheaStore.setState({
    user: { id: 'client-1', email: 'client@example.com', name: 'Client', role: 'client' }, authChecked: true,
    text, projectType: 'website', analysis: { ...analysis, items: analysis.items.map((item) => ({ ...item, label: 'confirmed' as const })) },
    currentStep: 3, aiConsent: 'accepted', aiEnabled: true,
    aiQuestions: { status: 'ready', questions: [aiQuestion], requestHash: aiRequestHash(text, 'website') },
    answers: [], openedAiQuestionIds: [], ui: { ...useRheaStore.getState().ui, sessionTopicIds: [], deferredTopicIds: [] },
  });
}

describe('AI question card flow', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    useRheaStore.persist.clearStorage(); prepare();
  });
  afterEach(() => cleanup());

  it('shows the AI badge and receipt, hides Recommend, and snapshots an explicit Choose', () => {
    render(<StepDecide />);
    expect(screen.getByText('AI-suggested')).toBeInTheDocument();
    expect(screen.getByText('Because you wrote: “celebration cakes”')).toBeInTheDocument();
    expect(screen.queryByText('Recommend for me')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Choose A' }));
    expect(useRheaStore.getState().answers[0]).toMatchObject({
      choice: 'A', status: 'confirmed', origin: 'ai',
      snapshot: { topic: 'Order method', question: aiQuestion.text, optionTitle: 'Inquiry form', quote: 'celebration cakes' },
    });
    expect(useRheaStore.getState().boardLog.at(-1)).toMatchObject({ source: 'client', origin: 'ai' });
    expect(useRheaStore.getState().answers.filter((answer) => answer.status === 'confirmed' && answer.origin === 'ai').every((answer) => answer.snapshot !== undefined)).toBe(true);
  });

  it('keeps an AI question unanswered when deferred', () => {
    render(<StepDecide />);
    fireEvent.click(screen.getByRole('button', { name: 'Decide later' }));
    expect(useRheaStore.getState().answers).toEqual([]);
    expect(useRheaStore.getState().ui.deferredTopicIds).toContain('ai-order-method');
  });

  it('allows exactly one manual regeneration for the current request hash', () => {
    const hash = useRheaStore.getState().aiQuestions.requestHash!;
    expect(useRheaStore.getState().startAiQuestions(hash, true)).toBe(true);
    expect(useRheaStore.getState().startAiQuestions(hash, true)).toBe(false);
  });
});
