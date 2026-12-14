// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useRheaStore } from '@/lib/store';
import { LoadingProvider } from '@/components/LoadingProvider';
import AuthenticatedWorkspace from './AuthenticatedWorkspace';

vi.mock('@/components/AppHeader', () => ({ AppHeader: () => null }));
vi.mock('@/components/anim/ThreeBackdrop', () => ({ ThreeBackdrop: () => null }));

const user = { id: 'ai-flow-client', email: 'ai-flow@example.com', name: 'Client', role: 'client' as const };
const fallbackQuestions = [1, 2, 3].map((id) => ({
  itemId: `ai-offline-${id}`,
  topicId: `ai-offline-${id}`,
  topic: `Business detail ${id}`,
  text: 'What should the brief include?',
  whyItMatters: 'This helps complete the brief.',
  options: [
    { id: 'A' as const, title: 'Keep it flexible', time: 'Usually similar', work: 'Leave room', cost: 'Depends', effort: 1 as const, hoursVerified: false, aiDrafted: true },
    { id: 'B' as const, title: 'Decide now', time: 'Usually longer', work: 'Set a direction', cost: 'Depends', effort: 2 as const, hoursVerified: false, aiDrafted: true },
  ],
  origin: 'ai' as const,
  source: 'fallback' as const,
}));

function prepareReview() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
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
  const state = useRheaStore.getState();
  state.setUser(null);
  state.setUser(user);
  state.setText('Build a modern website quickly.');
  state.runAnalysis();
  if (useRheaStore.getState().currentStep !== 2) throw new Error('Expected the review step to be active.');
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useRheaStore.setState(useRheaStore.getInitialState(), true);
});

describe('authenticated AI questions consent flow', () => {
  it('starts the request after consent and displays fallback provenance', async () => {
    prepareReview();
    const questionFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: 'ok',
        source: 'fallback',
        message: 'Offline suggestions.',
        questions: fallbackQuestions,
      }),
    });
    const planFetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'disabled', commonRequirements: [] }) });
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === '/api/ai/questions') return questionFetch(url, init);
      if (url === '/api/ai/plan') return planFetch(url, init);
      throw new Error(`Unexpected fetch: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(
      <LoadingProvider>
        <AuthenticatedWorkspace user={user} onLogout={vi.fn().mockResolvedValue(undefined)} />
      </LoadingProvider>,
    );

    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Use AI to generate extra questions' }));

    await waitFor(() => expect(questionFetch).toHaveBeenCalledOnce());
    expect(planFetch).toHaveBeenCalledOnce();
    await waitFor(() => expect(useRheaStore.getState().aiQuestions.status).toBe('ready'), { timeout: 10_000 });
    expect(useRheaStore.getState()).toMatchObject({
      aiConsent: 'accepted',
      aiEnabled: true,
      aiQuestions: { status: 'ready', source: 'fallback', questions: fallbackQuestions },
    });
    expect(await screen.findByText('3 extra questions ready', {}, { timeout: 10_000 })).toBeInTheDocument();
    expect(await screen.findByText(/Offline suggestions based on missing or unclear details/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Regenerate once' }));
    await waitFor(() => expect(questionFetch).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(useRheaStore.getState().aiQuestions.status).toBe('ready'));
    expect(screen.queryByRole('button', { name: 'Regenerate once' })).not.toBeInTheDocument();
  }, 15_000);

  it('stores No thanks without sending the request', () => {
    prepareReview();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(
      <LoadingProvider>
        <AuthenticatedWorkspace user={user} onLogout={vi.fn().mockResolvedValue(undefined)} />
      </LoadingProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

    expect(useRheaStore.getState()).toMatchObject({ aiConsent: 'declined', aiEnabled: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
