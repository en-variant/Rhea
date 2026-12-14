// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StepPlan } from '@/components/studio/StepPlan';
import type { Analysis } from '@/lib/schemas';
import { FRIENDLY_BLOCKS } from '@/lib/studio/copy';
import { useDesignStore } from '@/lib/studio/store';

const analysis: Analysis = {
  text: 'A cozy cafe site',
  projectType: 'website',
  items: [],
};

describe('StepPlan delete feedback', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    vi.useFakeTimers();
    useDesignStore.getState().clearAll();
    useDesignStore.getState().ensureSeeded(analysis, [], {
      requestText: 'A cozy cafe site',
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('animates a removed suggestion before committing and announcing it', () => {
    const storedPlan = useDesignStore.getState().doc?.plan as {
      plan?: {
        pages: Array<{
          name: string;
          blocks: Array<{ sectionKey: string; level: string }>;
        }>;
      };
    };
    const suggested = storedPlan.plan?.pages
      .flatMap((page) =>
        page.blocks
          .filter((block) => block.level === 'suggested')
          .map((block) => ({ pageName: page.name, block })),
      )[0];
    expect(suggested).toBeDefined();
    if (!suggested) return;

    const onDeleteNotice = vi.fn();
    render(
      <StepPlan
        requestText="A cozy cafe site"
        analysis={analysis}
        answers={[]}
        onDeleteNotice={onDeleteNotice}
      />,
    );

    const friendlyName =
      FRIENDLY_BLOCKS[
        suggested.block.sectionKey as keyof typeof FRIENDLY_BLOCKS
      ]?.name ?? suggested.block.sectionKey;
    fireEvent.click(
      screen.getByRole('button', { name: `Remove ${friendlyName}` }),
    );

    expect(document.querySelector('.studio-delete-exit')).not.toBeNull();
    expect(onDeleteNotice).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(239);
    });
    expect(onDeleteNotice).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onDeleteNotice).toHaveBeenCalledTimes(1);
    expect(onDeleteNotice).toHaveBeenCalledWith(
      expect.stringContaining('removed from'),
    );
    expect(
      (useDesignStore.getState().doc?.plan as typeof storedPlan).plan?.pages
        .find((page) => page.name === suggested.pageName)
        ?.blocks.some((block) => block.sectionKey === suggested.block.sectionKey),
    ).toBe(false);
  });
});
