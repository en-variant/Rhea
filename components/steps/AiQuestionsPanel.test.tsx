// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { AiQuestionsPanel } from './AiQuestionsPanel';

vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => true,
}));

afterEach(cleanup);

function renderPanel(overrides: Partial<React.ComponentProps<typeof AiQuestionsPanel>> = {}) {
  const props: React.ComponentProps<typeof AiQuestionsPanel> = {
    consent: 'unset',
    status: 'idle',
    questions: [],
    source: null,
    message: null,
    canRegenerate: true,
    onAccept: vi.fn(),
    onDecline: vi.fn(),
    onRegenerate: vi.fn(),
    ...overrides,
  };
  return { props, ...render(<AiQuestionsPanel {...props} />) };
}

describe('AI questions panel', () => {
  it('updates consent when the user accepts or declines', () => {
    const { props, container } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Use AI to generate extra questions' }));
    fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

    expect(props.onAccept).toHaveBeenCalledOnce();
    expect(props.onDecline).toHaveBeenCalledOnce();
    expect(screen.getByText(/emails and phone numbers hidden/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Read the AI privacy notice' })).toHaveAttribute('href', '/privacy');
    const orb = screen.getByRole('button', { name: 'Use AI to generate extra questions' });
    expect(orb.querySelector('[class*="h-[78px]"]')).toBeInTheDocument();
    expect(orb).toHaveTextContent('Use AI');
    expect(orb).toHaveClass('focus-visible:ring-2', 'focus-visible:ring-[#1F4D3A]', 'focus-visible:ring-offset-4');
    expect(container.querySelector('[class*="bg-[#EFE6D0]/60"]')).toBeInTheDocument();
  });

  it('shows the progress trail and suppresses motion effects when reduced motion is enabled', () => {
    renderPanel({ consent: 'accepted', status: 'loading' });

    expect(screen.getByRole('status')).toHaveTextContent('Preparing tailored business questions');
    expect(screen.getByText('1. Redacted')).toBeInTheDocument();
    expect(screen.getByText('2. Reviewing gaps')).toBeInTheDocument();
    expect(screen.getByText('3. Writing questions')).toBeInTheDocument();
    expect(document.querySelectorAll('.animate-pulse')).toHaveLength(0);
  });

  it('keeps retry available after errors and labels offline fallback suggestions', async () => {
    const onRegenerate = vi.fn();
    const { rerender } = renderPanel({
      consent: 'accepted',
      status: 'failed',
      message: 'The service could not prepare suggestions.',
      onRegenerate,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRegenerate).toHaveBeenCalledOnce();

    rerender(
      <AiQuestionsPanel
        consent="accepted"
        status="ready"
        questions={[{ itemId: 'ai-one', topicId: 'ai-one', text: 'Question?', whyItMatters: 'Reason', options: [] }]}
        source="fallback"
        message="Offline suggestions."
        canRegenerate
        onAccept={vi.fn()}
        onDecline={vi.fn()}
        onRegenerate={onRegenerate}
      />,
    );
    expect(await screen.findByText(/Offline suggestions based on missing or unclear details/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Regenerate once' })).toBeInTheDocument();
  });
});
