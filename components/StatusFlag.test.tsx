// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StatusFlag } from './StatusFlag';

vi.mock('framer-motion', async (importOriginal) => ({
  ...await importOriginal<typeof import('framer-motion')>(),
  useReducedMotion: () => true,
}));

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
