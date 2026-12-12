// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StatusFlag } from './StatusFlag';
import { StatusBadge } from './StatusBadge';

vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => true,
}));

afterEach(cleanup);

describe('StatusFlag', () => {
  it('opens its note without activating the surrounding card', () => {
    const activateCard = vi.fn();
    render(
      <div onClick={activateCard}>
        <StatusFlag kind="tbc" />
      </div>,
    );

    const flag = screen.getByRole('button', { name: 'To be confirmed' });
    fireEvent.click(flag);

    expect(flag).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Not confirmed yet.');
    expect(activateCard).not.toHaveBeenCalled();
  });

  it('keeps both flags on one line and renders the tbc label without a squiggle', () => {
    const { rerender } = render(<StatusFlag kind="tbc" />);
    const tbcFlag = screen.getByRole('button', { name: 'To be confirmed' });
    expect(tbcFlag).toHaveClass('inline-flex', 'shrink-0', 'gap-1.5', 'whitespace-nowrap', 'no-underline');
    expect(screen.getByText('To be confirmed')).toHaveClass('whitespace-nowrap', 'no-underline');
    expect(tbcFlag.querySelector('svg')).not.toBeInTheDocument();

    rerender(<StatusFlag kind="confirmed" />);
    const confirmedFlag = screen.getByRole('button', { name: 'From your words' });
    expect(confirmedFlag).toHaveClass('inline-flex', 'shrink-0', 'gap-1.5', 'whitespace-nowrap');
    expect(screen.getByText('From your words')).toHaveClass('whitespace-nowrap');
  });

  it('keeps shared status badges on one line without underline styling', () => {
    const { container } = render(
      <>
        <StatusBadge label="confirmed" />
        <StatusBadge label="unclear" />
        <StatusBadge label="missing" />
      </>,
    );
    const badges = [...container.querySelectorAll('[data-status-badge]')];

    expect(badges).toHaveLength(3);
    for (const badge of badges) {
      expect(badge).toHaveClass('inline-flex', 'shrink-0', 'gap-1.5', 'whitespace-nowrap', 'no-underline');
      expect(badge.querySelector('span')).toHaveClass('whitespace-nowrap', 'no-underline');
    }
    expect(badges[1]).not.toHaveClass('wavy-underline');
  });

  it('keeps keyboard activation from reaching the surrounding review card', () => {
    const handleCardKeyDown = vi.fn();
    render(
      <div onKeyDown={handleCardKeyDown}>
        <StatusFlag kind="confirmed" />
      </div>,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'From your words' }), { key: 'Enter' });

    expect(handleCardKeyDown).not.toHaveBeenCalled();
  });
});
