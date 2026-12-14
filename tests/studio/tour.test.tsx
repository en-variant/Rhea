// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeCamera } from '@/components/studio/camera';
import { SpotlightTour } from '@/components/studio/tour/SpotlightTour';
import { StepPlan } from '@/components/studio/StepPlan';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';
import {
  getTourStepsForLevel,
  readTourDismissed,
  readTourMemory,
  TOUR_STEPS_25,
  writeTourDismissed,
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

  it('keeps navigation pinned outside the moving explanation card across steps', () => {
    render(
      <div>
        <div data-tour="studio-overview">Overview</div>
        <div data-tour="look-cards">Looks</div>
        <SpotlightTour
          open
          level="basic"
          jumpToStepId="look-cards"
          onSelectStudioStep={() => {}}
          onClose={() => {}}
        />
      </div>,
    );

    const card = document.querySelector<HTMLElement>(
      '[data-tour-card="true"]',
    );
    const backButton = screen.getByRole('button', { name: 'Back' });
    const nextButton = screen.getByRole('button', { name: 'Next' });
    expect(card?.classList.contains('fixed')).toBe(true);
    expect(card?.classList.contains('transition-[top,left,transform]')).toBe(true);
    expect(card?.style.top).not.toBe('');
    expect(card?.style.left).not.toBe('');
    expect(card?.contains(backButton)).toBe(false);
    expect(card?.contains(nextButton)).toBe(false);
    expect(backButton.className).toContain('fixed bottom-6 left-6 z-50');
    expect(nextButton.className).toContain('fixed bottom-6 right-6 z-50');

    const progressBar = screen.getByRole('progressbar');
    const initialProgress = Number(progressBar.getAttribute('aria-valuenow'));
    const total = Number(progressBar.getAttribute('aria-valuemax'));
    const backClassName = backButton.className;
    const nextClassName = nextButton.className;
    expect(total).toBe(24);

    for (let progress = initialProgress; progress < total; progress += 1) {
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(Number(progressBar.getAttribute('aria-valuenow'))).toBe(progress + 1);
      expect(backButton.className).toBe(backClassName);
      expect(nextButton.className).toBe(nextClassName);
    }

    expect(screen.getByRole('button', { name: 'Finish' })).toBeTruthy();

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(Number(progressBar.getAttribute('aria-valuenow'))).toBe(total - 1);
  });

  it('moves the explanation card to stay beside the highlighted target', async () => {
    const makeRect = (
      left: number,
      top: number,
      width: number,
      height: number,
    ) =>
      ({
        x: left,
        y: top,
        left,
        top,
        right: left + width,
        bottom: top + height,
        width,
        height,
        toJSON: () => ({}),
      }) as DOMRect;

    render(
      <div>
        <div data-tour="look-cards">Looks</div>
        <div data-tour="main-colour">Main colour</div>
        <SpotlightTour
          open
          level="basic"
          jumpToStepId="look-cards"
          onSelectStudioStep={() => {}}
          onClose={() => {}}
        />
      </div>,
    );

    const lookTarget = document.querySelector<HTMLElement>(
      '[data-tour="look-cards"]',
    )!;
    const colourTarget = document.querySelector<HTMLElement>(
      '[data-tour="main-colour"]',
    )!;
    Object.defineProperty(lookTarget, 'getBoundingClientRect', {
      configurable: true,
      value: () => makeRect(50, 80, 100, 80),
    });
    Object.defineProperty(colourTarget, 'getBoundingClientRect', {
      configurable: true,
      value: () => makeRect(800, 400, 80, 60),
    });

    const card = document.querySelector<HTMLElement>(
      '[data-tour-card="true"]',
    )!;
    await waitFor(() => expect(card.style.top).not.toBe('50%'));
    const firstPosition = { top: card.style.top, left: card.style.left };

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => {
      expect(card.style.top).not.toBe(firstPosition.top);
      expect(card.style.left).not.toBe(firstPosition.left);
    });
  });

  it('advances fallback plan Next to What we understood and Back returns to the sketch space', () => {
    const doc = { ...seedFromAnswers(null, []), plan: null };
    useDesignStore.setState({ doc, history: [], future: [] });

    render(
      <div>
        <div data-tour="studio-overview">Overview</div>
        <StepPlan
          requestText="Build a small business website"
          analysis={null}
          answers={[]}
          siteName="Test business"
        />
        <SpotlightTour
          open
          level="new"
          onSelectStudioStep={() => {}}
          onClose={() => {}}
        />
      </div>,
    );

    expect(screen.getByText('Your sketch space')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('What we understood')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Your sketch space')).toBeTruthy();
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
    expect(readTourDismissed()).toBe(true);
  });

  it('keeps tour dismissal persistent until an explicit replay clears it', () => {
    writeTourDismissed(true);
    expect(readTourDismissed()).toBe(true);

    writeTourDismissed(false);
    expect(readTourDismissed()).toBe(false);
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

  it('syncs the Advanced drawer to the tour step and recovers an unfinished demo', async () => {
    function StudioTourHarness() {
      const advancedOpen = useDesignStore((s) => s.ui.advancedOpen);
      return (
        <>
          <div data-tour="studio-overview">
            {advancedOpen ? (
              <div role="dialog" aria-modal="true" data-tour="advanced-panel">
                Advanced panel
              </div>
            ) : (
              <button data-tour="advanced">Open Advanced</button>
            )}
            <div data-tour="preview">Preview</div>
          </div>
          <SpotlightTour
            open
            level="new"
            jumpToStepId="advanced"
            onSelectStudioStep={(studioStep, advancedSettingsOpen) => {
              useDesignStore.getState().setStep(studioStep);
              useDesignStore.getState().setAdvancedOpen(advancedSettingsOpen);
            }}
            onClose={() => {}}
          />
        </>
      );
    }

    render(<StudioTourHarness />);
    expect(useDesignStore.getState().ui.step).toBe(1);
    expect(useDesignStore.getState().ui.advancedOpen).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      "Previous demo step wasn't completed yet.",
    );
    expect(useDesignStore.getState().ui.advancedOpen).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Go to previous step' }));
    await waitFor(() => {
      expect(screen.getByText('Advanced options')).toBeTruthy();
      expect(useDesignStore.getState().ui.advancedOpen).toBe(true);
    });
  });

  it('offers a recovery path rather than silently skipping a missing spotlight target', async () => {
    render(
      <>
        <div data-tour="studio-overview">
          <div data-tour="page-list">Page list</div>
        </div>
        <SpotlightTour
          open
          level="new"
          jumpToStepId="pages-tab"
          onSelectStudioStep={(studioStep, advancedSettingsOpen) => {
            useDesignStore.getState().setStep(studioStep);
            useDesignStore.getState().setAdvancedOpen(advancedSettingsOpen);
          }}
          onClose={() => {}}
        />
      </>,
    );

    expect(
      (await screen.findByRole('alert', {}, { timeout: 3000 })).textContent,
    ).toContain('This step is not ready yet');
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('14');
    fireEvent.click(screen.getByRole('button', { name: 'Continue anyway' }));
    expect(screen.getByText('Add, rename, reorder')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('15');
  });

  it('camera property test: always produces finite transforms within limits and falls back for tiny targets', () => {
    fc.assert(
      fc.property(
        fc.record({
          left: fc.integer({ min: 0, max: 1200 }),
          top: fc.integer({ min: 0, max: 900 }),
          width: fc.integer({ min: 1, max: 1400 }),
          height: fc.integer({ min: 1, max: 1000 }),
        }),
        fc.record({
          left: fc.constant(0),
          top: fc.constant(0),
          width: fc.integer({ min: 320, max: 1920 }),
          height: fc.integer({ min: 400, max: 1200 }),
        }),
        fc.boolean(),
        (target, container, reducedMotion) => {
          const res = computeCamera(target, container, { reducedMotion });
          expect(Number.isFinite(res.scale)).toBe(true);
          expect(Number.isFinite(res.tx)).toBe(true);
          expect(Number.isFinite(res.ty)).toBe(true);
          expect(res.scale).toBeGreaterThanOrEqual(1);
          expect(res.scale).toBeLessThanOrEqual(1.8);
          if (reducedMotion || target.width < 20 || target.height < 16) {
            expect(res.fallbackSpotlightOnly).toBe(true);
            expect(res.scale).toBe(1);
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  it('restores UI state snapshot on Escape and asks Keep what you changed if DesignDoc changed', () => {
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({
      doc,
      history: [],
      future: [],
      ui: {
        ...useDesignStore.getState().ui,
        step: 2,
        trying: false,
      },
    });

    const onClose = vi.fn();
    render(
      <div>
        <div data-tour="studio-overview">Overview</div>
        <SpotlightTour
          open={true}
          level="basic"
          onSelectStudioStep={(s) => useDesignStore.getState().setStep(s)}
          onClose={onClose}
        />
      </div>,
    );

    // Tour jumped to step 0 (studio-overview preferredStep: 0)
    expect(useDesignStore.getState().ui.step).toBe(0);

    // Mutate DesignDoc while tour is open
    useDesignStore.getState().applyLook('boldExpressive');

    // Escape triggers Keep/Restore prompt
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(
      screen.getByText('Keep what you changed while learning?'),
    ).toBeTruthy();

    // Choosing Restore what I had restores both UI step (2) and original doc
    fireEvent.click(screen.getByRole('button', { name: 'Restore what I had' }));
    expect(useDesignStore.getState().doc).toStrictEqual(doc);
    expect(useDesignStore.getState().ui.step).toBe(2);
    expect(onClose).toHaveBeenCalledWith(true);
  });
});
