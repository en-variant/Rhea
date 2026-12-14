// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => {
  const mk = () => () => ({ variable: '--mock-font' });
  return {
    DM_Serif_Display: mk(),
    Inter: mk(),
    Lora: mk(),
    Montserrat: mk(),
    Playfair_Display: mk(),
    Poppins: mk(),
    Source_Sans_3: mk(),
    Space_Grotesk: mk(),
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useAuth: () => ({ user: null, loading: false, authFetch: vi.fn(), setUser: vi.fn() }),
}));

import StudioClient from '@/components/studio/StudioClient';
import { useDesignStore } from '@/lib/studio/store';

describe('Studio keyboard-only workflow', () => {
  beforeEach(() => {
    window.innerWidth = 1440;
    useDesignStore.getState().clearAll();
  });

  afterEach(() => {
    cleanup();
  });

  it('supports add, reorder, edit, and delete via keyboard with coach line announcements', async () => {
    render(<StudioClient />);
    const live = document.querySelector('[aria-live="polite"]')!;

    // Switch to Step 2
    fireEvent.click(
      screen.getByRole('button', { name: 'Next: choose pages and sections' }),
    );

    // 1. Add a Text section via picker
    fireEvent.click(screen.getByRole('button', { name: '+ Add a section' }));
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Add a section' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Text section/i }));
    expect(live.textContent).toBe('Added Text section. Change its text in the card.');

    // 2. Edit its heading in SectionCard
    await waitFor(() => {
      expect(screen.getByLabelText('Heading')).toBeTruthy();
    }, { timeout: 2000 });
    fireEvent.change(screen.getByLabelText('Heading'), {
      target: { value: 'Updated via keyboard' },
    });
    const textBlock = useDesignStore
      .getState()
      .doc!.pages[0].blocks.find((b) => b.type === 'text');
    expect(textBlock?.type === 'text' && textBlock.props.heading).toBe(
      'Updated via keyboard',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    // 3. Reorder Text up with Alt+ArrowUp
    const textWrap = document.querySelector(
      `[data-block-id="${textBlock!.id}"]`,
    ) as HTMLElement;
    textWrap.focus();
    fireEvent.keyDown(textWrap, { key: 'ArrowUp', altKey: true });
    expect(live.textContent).toBe('Text section moved up. Position 2 of 4.');

    // 4. Delete with Delete key
    fireEvent.keyDown(textWrap, { key: 'Delete' });
    await waitFor(() => expect(live.textContent).toBe('Text section removed. Use Undo to bring it back.'));
    expect(
      useDesignStore
        .getState()
        .doc!.pages[0].blocks.some((b) => b.id === textBlock!.id),
    ).toBe(false);
  });
});
