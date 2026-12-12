// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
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

import StudioSelfTestPage from '@/app/studio/selftest/page';
import { DebugPanel } from '@/components/studio/debug/DebugPanel';
import * as cssVars from '@/lib/studio/cssVars';
import { isStudioTestEnabled } from '@/lib/studio/fixtures';
import { useDesignStore } from '@/lib/studio/store';

describe('Studio self-test and test aids', () => {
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
    vi.restoreAllMocks();
  });

  it('passes every line on /studio/selftest', async () => {
    render(<StudioSelfTestPage />);
    await waitFor(() => {
      expect(screen.getByTestId('selftest-summary').textContent).toContain(
        'ALL PASS',
      );
    });
    const items = document.querySelectorAll('[data-selftest-status]');
    expect(items.length).toBeGreaterThanOrEqual(9);
    for (const item of items) {
      expect(item.getAttribute('data-selftest-status')).toBe('PASS');
    }
  });

  it('fails at least one line when --d-primary colour variable is deliberately broken', async () => {
    const orig = cssVars.tokensToCssVars;
    const spy = vi.spyOn(cssVars, 'tokensToCssVars').mockImplementation((tokens) => ({
      ...orig(tokens),
      '--d-primary': '#000000',
    }));

    render(<StudioSelfTestPage />);
    await waitFor(() => {
      expect(screen.getByTestId('selftest-summary').textContent).toContain(
        'FAIL',
      );
    });
    const failedItems = document.querySelectorAll(
      '[data-selftest-status="FAIL"]',
    );
    expect(failedItems.length).toBeGreaterThanOrEqual(1);
    spy.mockRestore();
  });

  it('DebugPanel adds no check work when closed and respects production gate', () => {
    const { container } = render(<DebugPanel answers={[]} />);
    expect(container.textContent).toBe('Debug');

    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_STUDIO_TEST', '');
    expect(isStudioTestEnabled()).toBe(false);

    vi.stubEnv('NEXT_PUBLIC_STUDIO_TEST', 'true');
    expect(isStudioTestEnabled()).toBe(true);
    vi.unstubAllEnvs();
  });
});
