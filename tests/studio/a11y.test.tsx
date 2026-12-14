// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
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

describe('Studio accessibility (axe-core)', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
  });

  afterEach(() => {
    cleanup();
  });

  it('has no serious or critical axe violations across Steps 1, 2, and 3', async () => {
    const { container } = render(<StudioClient />);

    // Step 1: Look
    let results = await axe.run(container);
    let severe = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(severe).toEqual([]);

    // Step 2: Pages
    fireEvent.click(
      screen.getByRole('button', { name: 'Next: choose pages and sections' }),
    );
    results = await axe.run(container);
    severe = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(severe).toEqual([]);

    // Step 3: Check and save
    fireEvent.click(
      screen.getByRole('button', { name: 'Next: check and save' }),
    );
    results = await axe.run(container);
    severe = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(severe).toEqual([]);
  });
});
