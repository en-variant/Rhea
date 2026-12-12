// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getFontEmbedCSS, toPng } = vi.hoisted(() => ({
  getFontEmbedCSS: vi.fn(),
  toPng: vi.fn()
}));

vi.mock('html-to-image', () => ({ getFontEmbedCSS, toPng }));
vi.mock('./PaperCrumple', () => ({ default: () => null }));

import PaperSwap from './PaperSwap';

describe('PaperSwap', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    });
    getFontEmbedCSS.mockResolvedValue('@font-face {}');
    toPng.mockResolvedValue('data:image/png;base64,old-content');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('snapshots the current content before applying the swap update', async () => {
    const swapRef = createRef();
    const valueSetter = { current: null };
    let textAtSnapshot = '';

    function Harness() {
      const [value, setValue] = useState('old content');
      valueSetter.current = setValue;
      return (
        <PaperSwap ref={swapRef}>
          <p>{value}</p>
        </PaperSwap>
      );
    }

    toPng.mockImplementation(async (host) => {
      textAtSnapshot = host.textContent;
      return 'data:image/png;base64,old-content';
    });

    render(<Harness />);
    await act(async () => {
      await swapRef.current.swap(() => valueSetter.current('new content'));
    });

    expect(textAtSnapshot).toBe('old content');
    expect(screen.getByText('new content')).toBeInTheDocument();
    expect(toPng).toHaveBeenCalledOnce();
  });

  it('reuses a prepared snapshot for the next swap', async () => {
    const swapRef = createRef();
    const valueSetter = { current: null };
    let textAtSnapshot = '';

    function Harness() {
      const [value, setValue] = useState('old content');
      valueSetter.current = setValue;
      return (
        <PaperSwap ref={swapRef}>
          <p>{value}</p>
        </PaperSwap>
      );
    }

    toPng.mockImplementation(async host => {
      textAtSnapshot = host.textContent;
      return 'data:image/png;base64,old-content';
    });

    render(<Harness />);
    await act(async () => {
      await swapRef.current.prepare();
    });
    await act(async () => {
      await swapRef.current.swap(() => valueSetter.current('new content'));
    });

    expect(textAtSnapshot).toBe('old content');
    expect(screen.getByText('new content')).toBeInTheDocument();
    expect(getFontEmbedCSS).toHaveBeenCalledOnce();
    expect(toPng).toHaveBeenCalledOnce();
  });

  it('skips pre-capture when reduced motion is enabled', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const swapRef = createRef();
    render(
      <PaperSwap ref={swapRef}>
        <p>content</p>
      </PaperSwap>
    );

    let snapshot;
    await act(async () => {
      snapshot = await swapRef.current.prepare();
    });

    expect(snapshot).toBeNull();
    expect(getFontEmbedCSS).not.toHaveBeenCalled();
    expect(toPng).not.toHaveBeenCalled();
  });
});
