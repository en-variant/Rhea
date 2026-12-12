// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpotlightTour } from '@/components/studio/tour/SpotlightTour';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';
import {
  getTourStepsForLevel,
  readTourMemory,
  TOUR_STEPS_25,
} from '@/lib/studio/tourSteps';

describe('Spec 4 G: SpotlightTour', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useDesignStore.getState().clearAll();
  });

  afterEach(() => {
    cleanup();
  });

  it('provides 25 steps for new, 9 for basic, and 0 for expert', () => {
    expect(TOUR_STEPS_25).toHaveLength(25);
    expect(getTourStepsForLevel('new')).toHaveLength(25);
    expect(getTourStepsForLevel('basic')).toHaveLength(9);
    expect(getTourStepsForLevel('expert')).toHaveLength(0);
  });

  it('skips missing targets, runs Show me sandbox without mutating DesignDoc, and Esc skips with memory', () => {
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });
    const beforeDoc = useDesignStore.getState().doc;

    const onClose = vi.fn();
    const onSelectStep = vi.fn();

    render(
      <div>
        <div data-tour="studio-overview">Overview</div>
        <div data-tour="look-cards">Looks</div>
        <SpotlightTour
          open={true}
          level="basic"
          jumpToStepId="look-cards"
          onSelectStudioStep={onSelectStep}
          onClose={onClose}
        />
      </div>,
    );

    expect(screen.getByText('Pick a look')).toBeTruthy();
    expect(screen.getByText('Skip tour')).toBeTruthy();

    // Show me sandbox does not mutate real DesignDoc
    fireEvent.click(screen.getByRole('button', { name: /show me/i }));
    expect(screen.getByLabelText('Sandbox preview')).toBeTruthy();
    expect(useDesignStore.getState().doc).toBe(beforeDoc);

    // Escape skips tour and saves memory
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledWith(true);
    const mem = readTourMemory();
    expect(mem?.done).toBe(false);
    expect(mem?.lastStep).toBeGreaterThanOrEqual(0);
  });

  it('offers Continue the tour from step N when reopened after leaving early', () => {
    window.localStorage.setItem(
      'rhea-studio-tour-v1',
      JSON.stringify({ level: 'basic', lastStep: 3, done: false }),
    );

    render(
      <SpotlightTour
        open={true}
        level="basic"
        onSelectStudioStep={() => {}}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText('Continue the tour from step 4?')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Continue from step 4' }),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Start over' })).toBeTruthy();
  });
});
