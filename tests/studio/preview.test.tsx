// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

import type { Answer } from '@/lib/schemas';
import { Canvas } from '@/components/studio/Canvas';
import { useDesignStore } from '@/lib/studio/store';

function ans(topicId: string, choice: Answer['choice']): Answer {
  return {
    itemId: `item_${topicId}`,
    topicId,
    choice,
    value: 'Selected',
    status: 'confirmed',
    at: '2026-12-12T00:00:00.000Z',
  };
}

describe('Studio Preview mode interactions', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
  });

  afterEach(() => {
    cleanup();
  });

  it('switches page when clicking nav link in Preview mode', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [ans('pages', 'B')]);

    render(<Canvas device="desktop" preview={true} />);

    const page2Btn = screen.getByRole('button', { name: 'Page 2' });
    fireEvent.click(page2Btn);

    const activeId = useDesignStore.getState().doc!.activePageId;
    const activePage = useDesignStore
      .getState()
      .doc!.pages.find((p) => p.id === activeId);
    expect(activePage?.name).toBe('Page 2');
  });

  it('validates contactForm in Preview mode and shows Demo only message on success', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, [
      ans('pages', 'A'),
      ans('contact_form', 'A'),
    ]);

    render(<Canvas device="desktop" preview={true} />);

    const submit = screen.getByRole('button', { name: 'Send message' });
    fireEvent.click(submit);

    expect(screen.getByText('Name is required.')).toBeTruthy();
    expect(screen.getByText('Email is required.')).toBeTruthy();
    expect(screen.getByText('Message is required.')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Alex' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'alex@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'Hello' },
    });
    fireEvent.click(submit);

    expect(screen.getByText('Demo only. Nothing was sent.')).toBeTruthy();
  });
});
