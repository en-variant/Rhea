// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useRheaStore } from '@/lib/store';

vi.mock('@/components/background/BackgroundMedia', () => ({
  BackgroundMedia: () => null,
}));

import { StepPaste } from './StepPaste';

beforeEach(() => {
  useRheaStore.getState().setProjectType('website');
  useRheaStore.getState().setText('');
});

afterEach(cleanup);

describe('StepPaste project type flip', () => {
  it('switches the mode announcement, placeholder, and sample chips to branding', () => {
    render(<StepPaste />);

    expect(screen.getByRole('radio', { name: 'Website' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: 'Logo and branding' }));

    expect(screen.getByRole('radio', { name: 'Logo and branding' })).toHaveAttribute('aria-checked', 'true');
    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent(
      "You're now working on a Logo and branding project",
    );
    expect(screen.getByLabelText('Client project request')).toHaveAttribute(
      'placeholder',
      'Nothing pasted yet—drop in a logo or branding brief, or try one of the samples below.',
    );
    expect(screen.getByRole('button', { name: 'Vague branding request' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Vague request' })).not.toBeInTheDocument();
  });
});
