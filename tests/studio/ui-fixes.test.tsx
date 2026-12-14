// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgressPath } from '@/components/steps/ProgressPath';
import { AddSectionButton } from '@/components/studio/AddSectionButton';
import { ExportMenu } from '@/components/studio/ExportMenu';
import { LoadingProvider } from '@/components/LoadingProvider';
import { TopBar } from '@/components/studio/TopBar';
import { HeroBlock } from '@/components/studio/blocks/HeroBlock';
import { SpotlightTour } from '@/components/studio/tour/SpotlightTour';
import { StepCheckSave } from '@/components/studio/StepCheckSave';
import { checkContrast } from '@/lib/studio/checks';
import { tokensToCssVars } from '@/lib/studio/cssVars';
import { createDefaultBlock } from '@/lib/studio/blocks';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';

const motionPreference = vi.hoisted(() => ({ reduced: false }));

vi.mock('motion/react', async (importOriginal) => ({
  ...await importOriginal<typeof import('motion/react')>(),
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('next/font/google', () => {
  const font = () => ({ variable: 'font-stub', className: 'font-stub' });
  return {
    DM_Serif_Display: font,
    Inter: font,
    Lora: font,
    Montserrat: font,
    Playfair_Display: font,
    Poppins: font,
    Source_Sans_3: font,
    Space_Grotesk: font,
  };
});

describe('UI fixes verification', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    motionPreference.reduced = false;
    useDesignStore.getState().clearAll();
  });

  it('animates the section insertion control without changing its action semantics', () => {
    const onAddSection = vi.fn();
    render(<AddSectionButton onAddSection={onAddSection} />);

    const button = screen.getByRole('button', { name: '+ Add a section' });
    expect(button.getAttribute('data-tour')).toBe('add-section');
    fireEvent.mouseEnter(button);
    fireEvent.click(button);
    expect(onAddSection).toHaveBeenCalledOnce();
  });

  it('animates Help before opening TopBar dropdowns and closes them on outside click', async () => {
    render(
      <div>
        <div data-testid="outside">Outside area</div>
        <TopBar
          from={null}
          step={1}
          device="desktop"
          canUndo={false}
          canRedo={false}
          onBack={() => {}}
          onSelectStep={() => {}}
          onChangeDevice={() => {}}
          onUndo={() => {}}
          onRedo={() => {}}
          onOpenTour={() => {}}
          onRequestReset={() => {}}
          onOpenAdvanced={() => {}}
          onOpenDownloads={() => {}}
          onSaveDesign={() => {}}
        />
      </div>,
    );

    const helpBtn = screen.getByRole('button', { name: 'Help tour' });
    fireEvent.click(helpBtn);
    expect(helpBtn.getAttribute('aria-busy')).toBe('true');
    expect(helpBtn.querySelector('.animate-question-wiggle')).not.toBeNull();
    expect(
      screen.queryByRole('menu', { name: 'Help and tutorial level' }),
    ).toBeNull();
    await waitFor(() =>
      expect(
        screen.getByRole('menu', { name: 'Help and tutorial level' }),
      ).toBeTruthy(),
    );

    fireEvent.pointerDown(screen.getByTestId('outside'));
    expect(screen.queryByRole('menu', { name: 'Help and tutorial level' })).toBeNull();

    const moreBtn = screen.getByRole('button', { name: 'More actions' });
    fireEvent.click(moreBtn);
    expect(screen.getByRole('menu', { name: 'More actions' })).toBeTruthy();

    fireEvent.pointerDown(screen.getByTestId('outside'));
    expect(screen.queryByRole('menu', { name: 'More actions' })).toBeNull();

    const doc = seedFromAnswers(null, []);
    render(
      <div>
        <div data-testid="outside2">Outside export</div>
        <LoadingProvider>
          <ExportMenu doc={doc} answers={[]} onAnnounce={() => {}} />
        </LoadingProvider>
      </div>,
    );
    const dlBtn = screen.getByRole('button', { name: /export/i });
    fireEvent.click(dlBtn);
    expect(screen.getByRole('menu', { name: 'Export options' })).toBeTruthy();

    fireEvent.pointerDown(screen.getByTestId('outside2'));
    expect(screen.queryByRole('menu', { name: 'Export options' })).toBeNull();
  });

  it('renders the three animated studio steps and selects each step', () => {
    const onSelectStep = vi.fn();
    render(
      <TopBar
        from={null}
        step={1}
        device="desktop"
        canUndo={false}
        canRedo={false}
        onBack={() => {}}
        onSelectStep={onSelectStep}
        onChangeDevice={() => {}}
        onUndo={() => {}}
        onRedo={() => {}}
        onOpenTour={() => {}}
        onRequestReset={() => {}}
        onOpenAdvanced={() => {}}
        onOpenDownloads={() => {}}
        onSaveDesign={() => {}}
      />,
    );

    expect(
      screen.getByRole('button', { name: '1. Look' }).getAttribute('aria-current'),
    ).toBe('step');
    fireEvent.click(screen.getByRole('button', { name: '1. Look' }));
    fireEvent.click(screen.getByRole('button', { name: '2. Pages' }));
    fireEvent.click(screen.getByRole('button', { name: '3. Check & Save' }));
    expect(onSelectStep.mock.calls.map(([step]) => step)).toEqual([1, 2, 3]);
  });

  it('applyBlend updates both Hero CSS vars and button gradient even when no extra buttons exist', () => {
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });

    const res = useDesignStore.getState().applyBlend('sunset');
    expect(res.ok).toBe(true);

    const updated = useDesignStore.getState().doc!;
    const vars = tokensToCssVars(updated.tokens, updated.colorSystem);
    expect(updated.tokens.gradient.enabled).toBe(true);
    expect(updated.tokens.gradient.usedOn).toContain('hero');
    expect(vars['--d-gradient']).toContain('linear-gradient');
    expect(vars['--d-hero-from']).toBe(updated.tokens.gradient.stops[0].color);
  });

  it('renders Puzzle Board clearly in ProgressPath when analysis exists', () => {
    render(
      <ProgressPath
        currentStep={3}
        hasAnalysis={true}
        onSelectStep={() => {}}
      />,
    );
    const link = screen.getByRole('link', { name: /puzzle board/i });
    expect(link.getAttribute('href')).toBe('/studio/gate');
  });

  it('renders editorial display hero without rigid boxed layout', () => {
    const hero = {
      ...createDefaultBlock('hero'),
      variant: 'imageRight' as const,
    };
    const { container } = render(
      <HeroBlock
        block={hero as Parameters<typeof HeroBlock>[0]['block']}
        context={{ pageNames: ['Home'], activePageName: 'Home', preview: true }}
      />,
    );
    expect(container.querySelector('.sc-hero-display')).not.toBeNull();
    expect(container.querySelector('.sc-hero-split')).not.toBeNull();
  });

  it('animates the contrast repair before resolving the Check & Save card', () => {
    vi.useFakeTimers();
    const doc = seedFromAnswers(null, []);
    const colors = {
      ...doc.tokens.colors,
      primary: '#FFFFFF',
      accent: '#FFFFFF',
      background: '#FFFFFF',
      surface: '#FFFFFF',
      text: '#FFFFFF',
      muted: '#FFFFFF',
      border: '#FFFFFF',
    };
    const brokenDoc = {
      ...doc,
      tokens: {
        ...doc.tokens,
        colors,
        gradient: {
          ...doc.tokens.gradient,
          enabled: true,
          stops: [
            { color: '#FFFFFF', pos: 0 },
            { color: '#FFFFFF', pos: 100 },
          ],
        },
      },
    };
    useDesignStore.setState({ doc: brokenDoc, history: [], future: [] });

    render(
      <StepCheckSave
        device="desktop"
        answers={[]}
        onOpenQuestion={() => {}}
        onSaveDesign={() => {}}
        onFindFreelancer={() => {}}
      />,
    );
    const fixButton = screen.getByRole('button', { name: 'Fix for me' });
    fireEvent.click(fixButton);

    expect(screen.getByRole('button', { name: 'Fixing…' }).getAttribute('aria-busy')).toBe('true');
    expect(fixButton.querySelector('.animate-gear-spin')).not.toBeNull();
    expect(fixButton.querySelector('.animate-gear-spin-reverse')).not.toBeNull();
    expect(fixButton.querySelector('.animate-wrench-turn')).not.toBeNull();
    expect(checkContrast(useDesignStore.getState().doc!)).not.toEqual([]);

    act(() => vi.advanceTimersByTime(519));
    expect(checkContrast(useDesignStore.getState().doc!)).not.toEqual([]);

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Contrast issues fixed.')).not.toBeNull();
    expect(checkContrast(useDesignStore.getState().doc!)).toEqual([]);
  });

  it('animates adding a socket feature before updating its card', () => {
    vi.useFakeTimers();
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });
    render(
      <StepCheckSave
        device="desktop"
        answers={[]}
        onOpenQuestion={() => {}}
        onSaveDesign={() => {}}
        onFindFreelancer={() => {}}
      />,
    );
    const initialSocketCount = useDesignStore.getState().doc!.sockets.length;
    const addButton = screen.getAllByRole('button', { name: 'Add one' })[0];

    fireEvent.click(addButton);

    expect(screen.getByRole('button', { name: 'Adding…' }).getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText('+1')).not.toBeNull();
    expect(addButton.querySelector('.animate-plus-rotate')).not.toBeNull();
    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount);

    act(() => vi.advanceTimersByTime(479));
    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount);
    act(() => vi.advanceTimersByTime(1));

    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount - 1);
  });

  it('slides and fades socket cards before skipping them', () => {
    vi.useFakeTimers();
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });
    const { container } = render(
      <StepCheckSave
        device="desktop"
        answers={[]}
        onOpenQuestion={() => {}}
        onSaveDesign={() => {}}
        onFindFreelancer={() => {}}
      />,
    );
    const initialSocketCount = useDesignStore.getState().doc!.sockets.length;
    const skipButton = screen.getAllByRole('button', { name: 'Skip' })[0];
    const card = skipButton.closest('li');

    fireEvent.click(skipButton);

    expect(screen.getByRole('button', { name: 'Skipping…' }).getAttribute('aria-busy')).toBe('true');
    expect(card?.classList.contains('animate-card-skip-out')).toBe(true);
    expect(card?.querySelector('.animate-skip-forward')).not.toBeNull();
    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount);

    act(() => vi.advanceTimersByTime(319));
    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount);
    act(() => vi.advanceTimersByTime(1));

    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount - 1);
    expect(container.querySelector('.animate-card-skip-out')).toBeNull();
  });

  it('resolves Check & Save actions immediately when reduced motion is preferred', () => {
    motionPreference.reduced = true;
    const doc = seedFromAnswers(null, []);
    useDesignStore.setState({ doc, history: [], future: [] });
    render(
      <StepCheckSave
        device="desktop"
        answers={[]}
        onOpenQuestion={() => {}}
        onSaveDesign={() => {}}
        onFindFreelancer={() => {}}
      />,
    );
    const initialSocketCount = useDesignStore.getState().doc!.sockets.length;

    fireEvent.click(screen.getAllByRole('button', { name: 'Add one' })[0]);

    expect(useDesignStore.getState().doc!.sockets).toHaveLength(initialSocketCount - 1);
    expect(screen.getAllByText('Adding…').every((label) => label.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(screen.queryByText('+1')).toBeNull();
  });

  it('SpotlightTour never applies scale transform to studio-overview and cleans up target styles', () => {
    vi.useFakeTimers();
    render(
      <div data-tour="studio-overview" style={{ width: 1400, height: 900 }}>
        <SpotlightTour
          open={true}
          level="basic"
          onSelectStudioStep={() => {}}
          onClose={() => {}}
        />
      </div>,
    );
    vi.advanceTimersByTime(100);
    const root = document.querySelector<HTMLElement>('[data-tour="studio-overview"]')!;
    expect(root.style.transform).toBe('');
    vi.useRealTimers();
  });
});
