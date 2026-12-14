// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DevClearStorageButton } from './DevClearStorageButton';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('DevClearStorageButton', () => {
  it('clears storage and swaps its label inside a fixed trash-icon slot', () => {
    vi.useFakeTimers();
    window.localStorage.setItem('design', 'saved');
    window.sessionStorage.setItem('draft', 'pending');
    render(<DevClearStorageButton />);

    const button = screen.getByRole('button', { name: 'Clear local storage' });
    expect(button.querySelector('.h-4.w-4.shrink-0')).toBeInTheDocument();

    fireEvent.click(button);

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(button.querySelector('.animated-button-label__idle')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(button.querySelector('.animated-button-label__active')).toHaveAttribute(
      'aria-hidden',
      'false',
    );
    expect(button.querySelector('.animated-button-label__active')).toHaveTextContent(
      'Cleared!',
    );
  });
});
