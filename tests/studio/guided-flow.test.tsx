// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/studio',
}));
vi.mock('@/components/auth/AuthProvider', () => ({
  useOptionalAuth: () => null,
  useAuth: () => ({ user: null, loading: false, authFetch: vi.fn(), setUser: vi.fn() }),
}));

import StudioClient from '@/components/studio/StudioClient';
import { StudioAppShell } from '@/components/studio/StudioAppShell';
import { TransitionProvider } from '@/components/TransitionProvider';
import { BANNED_DEFAULT_UI_WORDS } from '@/lib/studio/copy';
import { useDesignStore } from '@/lib/studio/store';
import {
  readTourMemory,
  TOUR_DISMISSED_KEY,
} from '@/lib/studio/tourSteps';

describe('Guided Studio acceptance flow and wording rules', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.removeItem(TOUR_DISMISSED_KEY);
  });

  it('only reopens a dismissed tour after an explicit replay and starts at step one', async () => {
    window.localStorage.setItem(TOUR_DISMISSED_KEY, 'true');
    render(<StudioClient />);

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Help tour' }));
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Take the full tour' }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole('dialog', { name: 'Your sketch space' }),
      ).toBeTruthy();
    });
    expect(window.localStorage.getItem(TOUR_DISMISSED_KEY)).toBeNull();
    expect(readTourMemory()).toMatchObject({
      level: 'new',
      lastStep: 0,
      done: false,
    });
  });

  it('locks desktop Studio scrolling while leaving mobile content page-scrollable', () => {
    const { container } = render(
      <TransitionProvider>
        <StudioAppShell>
          <StudioClient />
        </StudioAppShell>
      </TransitionProvider>,
    );

    const shell = container.firstElementChild;
    expect(shell?.classList.contains('min-h-dvh')).toBe(true);
    expect(shell?.classList.contains('lg:h-dvh')).toBe(true);
    expect(shell?.classList.contains('lg:overflow-hidden')).toBe(true);
    expect(shell?.classList.contains('overflow-hidden')).toBe(false);
    expect(container.querySelector('header')?.classList.contains('shrink-0')).toBe(true);

    const studio = container.querySelector<HTMLElement>('[data-tour="studio-overview"]');
    expect(studio?.classList.contains('flex-1')).toBe(true);
    expect(studio?.classList.contains('lg:overflow-hidden')).toBe(true);
    const splitPane = studio?.querySelector('main');
    expect(splitPane?.classList.contains('flex-1')).toBe(true);
    expect(splitPane?.classList.contains('min-h-0')).toBe(true);
    expect(splitPane?.classList.contains('lg:overflow-hidden')).toBe(true);
    const lookCards = container.querySelector('[data-tour="look-cards"]');
    const lookContent = lookCards?.parentElement;
    expect(lookContent?.classList.contains('flex-1')).toBe(true);
    expect(lookContent?.classList.contains('lg:overflow-y-auto')).toBe(true);
    expect(
      lookContent?.parentElement?.classList.contains('flex-col'),
    ).toBe(true);
    const nextButton = screen.getByRole('button', {
      name: 'Next: choose pages and sections',
    });
    expect(nextButton.parentElement?.parentElement?.classList.contains('shrink-0')).toBe(true);
    expect(
      container
        .querySelector('[data-tour="preview"]')
        ?.classList.contains('overflow-y-visible'),
    ).toBe(true);
    expect(
      container
        .querySelector('[data-tour="preview"]')
        ?.classList.contains('lg:overflow-y-auto'),
    ).toBe(true);

    fireEvent.click(within(studio!).getByRole('button', { name: '2. Pages' }));
    const pagesCanvas = container.querySelector('.stable-scroll-canvas');
    expect(pagesCanvas?.classList.contains('overflow-y-visible')).toBe(true);
    expect(pagesCanvas?.classList.contains('lg:overflow-y-auto')).toBe(true);

    fireEvent.click(within(studio!).getByRole('button', { name: '3. Check & Save' }));
    const reviewPanes = studio!.querySelectorAll('main > div.grid > div');
    expect(reviewPanes).toHaveLength(2);
    reviewPanes.forEach((pane) => {
      expect(pane.classList.contains('overflow-y-visible')).toBe(true);
      expect(pane.classList.contains('lg:overflow-y-auto')).toBe(true);
    });

  });

  it('reveals advanced settings from the animated More options control', async () => {
    render(<StudioClient />);

    const moreOptions = screen.getByRole('button', { name: 'More options' });
    expect(moreOptions.getAttribute('aria-expanded')).toBe('false');

    fireEvent.mouseEnter(moreOptions);
    fireEvent.click(moreOptions);

    expect(moreOptions.getAttribute('aria-expanded')).toBe('true');
    await waitFor(() => {
      expect(
        screen.getByRole('dialog', { name: 'Advanced settings' }),
      ).toBeTruthy();
    });
  });

  it('animates the close button, Escape, and backdrop dismissal', async () => {
    render(<StudioClient />);
    const openDrawer = async () => {
      fireEvent.click(screen.getByRole('button', { name: 'More options' }));
      await waitFor(() => {
        expect(screen.getByRole('dialog', { name: 'Advanced settings' })).toBeTruthy();
      });
    };
    const expectClosed = async () => {
      await waitFor(
        () => {
          expect(
            screen.queryByRole('dialog', { name: 'Advanced settings' }),
          ).toBeNull();
        },
        { timeout: 2000 },
      );
    };

    await openDrawer();
    fireEvent.click(screen.getByRole('button', { name: 'Close Advanced settings' }));
    expect(screen.getByText('Closing')).toBeTruthy();
    await expectClosed();

    await openDrawer();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Closing')).toBeTruthy();
    await expectClosed();

    await openDrawer();
    fireEvent.click(screen.getByTestId('advanced-settings-backdrop'));
    expect(screen.getByText('Closing')).toBeTruthy();
    await expectClosed();
  });

  it('morphs preview toolbar actions and activates the site preview', async () => {
    const { container } = render(<StudioClient />);

    fireEvent.click(
      screen.getByRole('button', { name: 'Next: choose pages and sections' }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Try it' }));
    expect(screen.getByRole('button', { name: 'Back to editing' })).toBeTruthy();
    expect(
      screen.getByText(
        'Try-it mode: Click buttons, menu links, and actions as your visitors will.',
      ),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back to editing' }));
    fireEvent.click(screen.getByRole('button', { name: 'Full screen' }));

    expect(
      container
        .querySelector('[data-tour="studio-overview"]')
        ?.getAttribute('data-fullscreen'),
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Go to website' }));
    expect(screen.getByRole('button', { name: 'Back to editing' })).toBeTruthy();
  });

  it('completes the full acceptance test with Advanced settings closed and accurate coach lines', async () => {
    render(<StudioClient />);

    // Default step 1 coach line
    const live = document.querySelector('[aria-live="polite"]')!;
    expect(live.textContent).toContain(
      'Step 1 of 3. Pick a look, then make it yours.',
    );

    // 1. Pick a look
    fireEvent.click(screen.getByRole('button', { name: /Warm and friendly/i }));
    expect(live.textContent).toContain(
      'Look changed to Warm and friendly. You can undo with the arrow at the top.',
    );

    // 2. Change main colour
    fireEvent.click(
      screen.getByRole('button', { name: /Choose Ocean colour #0B5FA5/i }),
    );
    expect(live.textContent).toContain(
      'Main colour changed to #0B5FA5. Use the undo arrow to go back.',
    );

    // 3. Go to Step 2
    fireEvent.click(
      screen.getByRole('button', { name: 'Next: choose pages and sections' }),
    );
    expect(live.textContent).toContain(
      'Step 2 of 3. Click any section to change it.',
    );

    // 4. Click hero to open SectionCard and edit headline
    const heroSection = document.querySelector(
      '[data-block-type="hero"]',
    ) as HTMLElement;
    fireEvent.click(heroSection);

    await waitFor(() => {
      expect(screen.getByLabelText('Headline')).toBeTruthy();
    });
    fireEvent.change(screen.getByLabelText('Headline'), {
      target: { value: 'Guided Headline' },
    });
    expect(live.textContent).toContain(
      'Big opening area text updated. Use the undo arrow to go back.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    // 5. Add a section
    fireEvent.click(screen.getByRole('button', { name: '+ Add a section' }));
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Add a section' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: /Text section/i }));
    expect(
      useDesignStore
        .getState()
        .doc!.pages[0].blocks.some((b) => b.type === 'text'),
    ).toBe(true);

    // 6. Undo adding the section
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(
      useDesignStore
        .getState()
        .doc!.pages[0].blocks.some((b) => b.type === 'text'),
    ).toBe(false);

    // 7. Go to Step 3 and Save
    fireEvent.click(
      screen.getByRole('button', { name: 'Next: check and save' }),
    );
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Save my design' })[0],
    );
    expect(useDesignStore.getState().doc!.savedAt).toBeTruthy();
    expect(
      screen.getAllByText('Design saved to your brief.').length,
    ).toBeGreaterThan(0);
  });

  it('never shows banned technical words in the default UI of Steps 1, 2, and 3', () => {
    const { container } = render(<StudioClient />);

    const assertNoBannedWords = (stepName: string) => {
      const text = (container.textContent ?? '').toLowerCase();
      for (const word of BANNED_DEFAULT_UI_WORDS) {
        const re = new RegExp(`\\b${word}\\b`, 'i');
        expect(re.test(text), `Found banned word "${word}" in ${stepName}`).toBe(
          false,
        );
      }
    };

    assertNoBannedWords('Step 1');

    fireEvent.click(
      screen.getByRole('button', { name: 'Next: choose pages and sections' }),
    );
    assertNoBannedWords('Step 2');

    fireEvent.click(
      screen.getByRole('button', { name: 'Next: check and save' }),
    );
    assertNoBannedWords('Step 3');
  });
});
