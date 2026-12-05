import { useRef } from 'react';
// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { ChecklistTopic } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { OptionStage } from '@/components/stage/OptionStage';
import { useZoom } from '@/components/stage/useZoom';

const topic: ChecklistTopic = {
  id: 'menu', topic: 'Navigation menu', whatIsThis: 'This is a row of links.', region: 'header', priority: 1,
  patterns: [], negations: [], question: 'Which menu?', whyItMatters: 'It helps visitors move around.',
  options: [{ id: 'A', title: 'Simple', time: 'Draft estimate', work: 'Example only', cost: 'Not priced', effort: 1, typicalHours: [1, 3], hoursVerified: false }],
  recommended: 'A', verified: true,
};

afterEach(() => cleanup());

beforeEach(() => {
  useRheaStore.setState({ stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false } });
});

describe('OptionStage shell', () => {
  it('opens with a map and reveals the explainer when intro is skipped', () => {
    useRheaStore.getState().openTopic('menu');
    render(<OptionStage topic={topic} />);
    expect(screen.getByText('Typical layout, for orientation. This is not your site.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }));
    expect(screen.getByText('This is a row of links.')).toBeInTheDocument();
    expect(useRheaStore.getState().stage.seenZoom).toBe(true);
  });


  it('uses the final zoom framing instantly when reduced motion is requested', async () => {
    function Probe() {
      const containerRef = useRef<HTMLDivElement>(null);
      const targetRef = useRef<HTMLDivElement>(null);
      const zoom = useZoom(containerRef, targetRef, true, 700, true);
      return <div ref={containerRef} data-testid="container"><div ref={targetRef} data-testid="target" /><output>{zoom.transform.scale}:{zoom.transition.duration}</output></div>;
    }
    const rect = (left: number, top: number, width: number, height: number) => ({
      x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON: () => ({}),
    }) as DOMRect;
    const original = HTMLElement.prototype.getBoundingClientRect;
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.getAttribute('data-testid') === 'container') return rect(0, 0, 200, 200);
      if (this.getAttribute('data-testid') === 'target') return rect(50, 50, 40, 40);
      return original.call(this);
    });
    render(<Probe />);
    expect(await screen.findByText('4:0')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('Escape closes the region and restores focus to its opener', async () => {
    render(<><button type="button">Open menu options</button><OptionStage topic={topic} /></>);
    const opener = screen.getByRole('button', { name: 'Open menu options' });
    opener.focus();
    act(() => useRheaStore.getState().openTopic('menu'));
    await screen.findByText('Skip intro');
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(useRheaStore.getState().stage.mode).toBe('idle'));
    await waitFor(() => expect(opener).toHaveFocus());
  });
});
