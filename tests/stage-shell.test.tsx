// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { ChecklistTopic } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { OptionStage } from '@/components/stage/OptionStage';

const topic: ChecklistTopic = {
  id: 'menu', topic: 'Navigation menu', whatIsThis: 'This is a row of links.', region: 'header', kind: 'visual', priority: 1,
  patterns: [], negations: [], question: 'Which menu?', whyItMatters: 'It helps visitors move around.',
  options: [{ id: 'A', title: 'Simple', time: 'Draft estimate', work: 'A compact row of links.', cost: 'Not priced', effort: 1, typicalHours: [1, 3], hoursVerified: false, preview: { component: 'nav', props: { variant: 'simple', items: 5, dropdown: false } } }],
  recommended: 'A', verified: true,
};

afterEach(() => cleanup());

beforeEach(() => {
  useRheaStore.setState({ stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false } });
});

describe('OptionStage shell', () => {
  it('opens with the generic page and reveals the explainer when intro is skipped', () => {
    useRheaStore.getState().openTopic('menu');
    render(<OptionStage topic={topic} />);
    expect(screen.getByText('Typical layout, for orientation. This is not your site.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }));
    expect(screen.getByText('This is a row of links.')).toBeInTheDocument();
    expect(useRheaStore.getState().stage.seenZoom).toBe(true);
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
