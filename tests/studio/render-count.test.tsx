// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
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

import { Canvas } from '@/components/studio/Canvas';
import { useDesignStore } from '@/lib/studio/store';

describe('Studio Canvas render-count invariant', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('updates CSS variables without re-rendering any block across 20 colour token changes', () => {
    const store = useDesignStore.getState();
    store.ensureSeeded(null, []);

    render(<Canvas device="desktop" preview={false} />);

    const root = screen.getByTestId('canvas-root');
    const initialCounts = Array.from(
      root.querySelectorAll('[data-render-count]'),
    ).map((el) => el.getAttribute('data-render-count'));

    expect(initialCounts.length).toBeGreaterThan(0);

    for (let i = 0; i < 20; i++) {
      const hex = `#${String(10 + i).padStart(2, '0')}4D3A`;
      useDesignStore.getState().setTokenGroup('colors', {
        ...useDesignStore.getState().doc!.tokens.colors,
        primary: hex,
        secondary: hex,
        accent: hex,
      });
    }

    const afterCounts = Array.from(
      root.querySelectorAll('[data-render-count]'),
    ).map((el) => el.getAttribute('data-render-count'));

    expect(afterCounts).toEqual(initialCounts);
    expect(root.style.getPropertyValue('--d-primary')).toBe('#294D3A');
  });
});
