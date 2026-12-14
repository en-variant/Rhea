// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgressPath } from '@/components/steps/ProgressPath';
import { AddSectionButton } from '@/components/studio/AddSectionButton';
import { ExportMenu } from '@/components/studio/ExportMenu';
import { TopBar } from '@/components/studio/TopBar';
import { HeroBlock } from '@/components/studio/blocks/HeroBlock';
import { SpotlightTour } from '@/components/studio/tour/SpotlightTour';
import { StepCheckSave } from '@/components/studio/StepCheckSave';
import { checkContrast } from '@/lib/studio/checks';
import { tokensToCssVars } from '@/lib/studio/cssVars';
import { createDefaultBlock } from '@/lib/studio/blocks';
import { seedFromAnswers } from '@/lib/studio/seed';
import { useDesignStore } from '@/lib/studio/store';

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

  it('closes TopBar dropdowns and ExportMenu when clicking outside on the page', () => {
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
    expect(screen.getByRole('menu', { name: 'Help and tutorial level' })).toBeTruthy();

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
        <ExportMenu doc={doc} answers={[]} onAnnounce={() => {}} />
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

  it('repairs reported contrast problems and confirms the result in the Studio check panel', async () => {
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
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Fix for me' }));

    expect(await screen.findByText('Contrast issues fixed.')).toBeTruthy();
    expect(checkContrast(useDesignStore.getState().doc!)).toEqual([]);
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
