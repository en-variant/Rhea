// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { createRef } from 'react';
import { LandingExperience } from './LandingExperience';
import { AuthModal, type AuthModalHandle } from '@/components/auth/AuthModal';
import type { AuthUser } from '@/lib/auth';

const { routerPushMock, routerReplaceMock } = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
  routerReplaceMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: routerPushMock, replace: routerReplaceMock }),
}));

vi.mock('@/lib/rhea-motion', () => ({
  default: {
    rocket: vi.fn(async (_button: HTMLElement, options?: { onLaunch?: () => void }) => {
      options?.onLaunch?.();
    }),
    flipSwap: vi.fn(async (_element: HTMLElement, mutate: () => void | Promise<void>) => {
      await mutate();
    }),
    flipApart: vi.fn(async (_element: HTMLElement, mutate: () => void | Promise<void>) => {
      await mutate();
    }),
    typeInto: vi.fn(async () => undefined),
    morph: vi.fn((_trigger: HTMLElement, card: HTMLElement, options?: { backdrop?: HTMLElement }) => ({
      async open() {
        card.hidden = false;
        if (options?.backdrop) options.backdrop.hidden = false;
      },
      async close() {
        card.hidden = true;
        if (options?.backdrop) options.backdrop.hidden = true;
      },
    })),
    commit: vi.fn(async (mutate: () => void) => mutate()),
  },
}));

function renderLanding(onSuccess: (user: AuthUser) => void = () => undefined) {
  return render(<LandingExperience onSuccess={onSuccess} />);
}

let originalMatchMedia: PropertyDescriptor | undefined;
let originalShowModal: PropertyDescriptor | undefined;
let originalClose: PropertyDescriptor | undefined;
let originalIntersectionObserver: PropertyDescriptor | undefined;

beforeEach(() => {
  routerPushMock.mockClear();
  routerReplaceMock.mockClear();
  originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({
      matches: false,
      media: '',
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
  originalShowModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    },
  });
  originalIntersectionObserver = Object.getOwnPropertyDescriptor(globalThis, 'IntersectionObserver');
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    configurable: true,
    value: class implements IntersectionObserver {
      readonly root: Element | Document | null = null;
      readonly rootMargin = '0px';
      readonly thresholds = [0];

      constructor(private readonly callback: IntersectionObserverCallback) {}

      observe(target: Element) {
        const bounds = target.getBoundingClientRect();
        this.callback(
          [{
            boundingClientRect: bounds,
            intersectionRatio: 1,
            intersectionRect: bounds,
            isIntersecting: true,
            rootBounds: null,
            target,
            time: 0,
          }],
          this,
        );
      }

      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  });
});

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
  if (originalMatchMedia) Object.defineProperty(window, 'matchMedia', originalMatchMedia);
  else Reflect.deleteProperty(window, 'matchMedia');
  if (originalShowModal) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
  if (originalIntersectionObserver) Object.defineProperty(globalThis, 'IntersectionObserver', originalIntersectionObserver);
  else Reflect.deleteProperty(globalThis, 'IntersectionObserver');
});

describe('LandingExperience', () => {
  it('keeps auth-modal opening and form state local to the modal', () => {
    const modalRef = createRef<AuthModalHandle>();
    let hostRenders = 0;

    function ModalHost() {
      hostRenders += 1;
      return (
        <>
          <button type="button" onClick={() => modalRef.current?.open()}>
            Open auth modal
          </button>
          <AuthModal ref={modalRef} onSuccess={() => undefined} />
        </>
      );
    }

    render(<ModalHost />);
    const initialHostRenders = hostRenders;
    const originalOverflow = document.body.style.overflow;

    fireEvent.click(screen.getByRole('button', { name: 'Open auth modal' }));
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'rhea@example.test' },
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveValue('rhea@example.test');
    expect(hostRenders).toBe(initialHostRenders);
    expect(document.body.style.overflow).toBe(originalOverflow);
  });

  it('starts the page at role choice and keeps the remaining sections in order', () => {
    const { container } = renderLanding();
    const sectionIds = Array.from(container.querySelectorAll('main > section'), (section) => section.id);

    expect(sectionIds).toEqual(['choose-role', 'how-it-works', 'receipt-story', 'thread-end', 'questions']);
    expect(screen.getByRole('link', { name: 'Rhea Notebook — home' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('link', { name: 'Get started' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'How it works' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Two sides. One shared understanding.' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Choose your side' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore the client experience' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore the freelancer experience' })).toBeInTheDocument();
    expect(container.querySelector('[data-thread-story-cards]')).toBeInTheDocument();
    expect(container.querySelector('[data-scroll-hint]')).toHaveTextContent('Scroll down');
    expect(container.querySelector('[data-thread-end]')).toHaveTextContent('See your path');
    const slider = container.querySelector('[data-rts]');
    expect(slider).toHaveAttribute('id', 'receipt-story');
    expect(container.querySelectorAll('#how-it-works')).toHaveLength(1);
    expect(container.querySelectorAll('#receipt-story')).toHaveLength(1);
    expect(slider?.querySelectorAll('[data-rts-slide]')).toHaveLength(2);
    expect(slider?.querySelectorAll('[data-rts-window]')).toHaveLength(2);
    expect(slider?.querySelectorAll('[data-rts-window] [data-rts-window-inner]')).toHaveLength(2);
    expect(container.querySelector('#receipt')?.closest('[data-rts]')).toBe(slider);
    expect(container.querySelector('[data-thread-end]')?.closest('[data-rts]')).toBeNull();
  });

  it('does not render the decorative scroll thread', () => {
    const { container } = renderLanding();
    expect(container.querySelector('.rhea-scroll-thread')).not.toBeInTheDocument();
  });

  it('keeps story cards selectable and lets manual choice override scroll playback', () => {
    const { container } = renderLanding();
    const slider = container.querySelector('[data-rts]');
    const storyCards = container.querySelectorAll<HTMLElement>('[data-story-step]');
    if (!slider || storyCards.length !== 3) throw new Error('Expected the three story choices.');

    fireEvent(slider, new CustomEvent('rhea:rts-progress', { detail: { storyIndex: 2 } }));
    expect(storyCards[2]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('region', { name: 'Rhea live receipt' })).toHaveTextContent(
      'Timeline and deadline',
    );

    fireEvent.click(storyCards[0]);
    fireEvent(slider, new CustomEvent('rhea:rts-progress', { detail: { storyIndex: 1 } }));
    expect(storyCards[0]).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(storyCards[1], { key: 'Enter' });
    expect(storyCards[1]).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens the Client login dialog immediately and removes its story thread on close', async () => {
    renderLanding();

    expect(screen.getByRole('heading', { name: 'Two sides. One shared understanding.' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(screen.getByText('How many pages should the website have?')).toBeInTheDocument();
    expect(document.body.querySelector('path[stroke="#FF6F59"]')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.body.querySelector('path[stroke="#FF6F59"]')).not.toBeInTheDocument();
  });

  it('opens the isolated auth modal from Sign in without locking page scroll', () => {
    renderLanding();
    const originalOverflow = document.body.style.overflow;

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(document.body.style.overflow).toBe(originalOverflow);
  });

  it('preserves role-card scroll reveal progress while the auth modal is open', async () => {
    const { container } = renderLanding();
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    if (!clientCard) throw new Error('Expected the Client role card to render.');

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close client sign in' })).toBeInTheDocument());
    const revealOpacity = clientCard.style.getPropertyValue('--reveal-opacity');
    const pointerEvents = clientCard.style.getPropertyValue('--card-pointer-events');
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(clientCard.style.getPropertyValue('--reveal-opacity')).toBe(revealOpacity);
    expect(clientCard.style.getPropertyValue('--card-pointer-events')).toBe(pointerEvents);
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Try the demo' })).not.toBeInTheDocument();
  });

  it('opens and closes the auth modal repeatedly without changing page scroll styles', async () => {
    const { container } = renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });
    const originalOverflow = document.body.style.overflow;
    for (let attempt = 0; attempt < 10; attempt += 1) {
      fireEvent.click(client);
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
      });
      expect(document.body.querySelector('dialog')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(document.activeElement).toBe(client);
    }
    expect(container.querySelector('.landing-dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe(originalOverflow);
    expect(document.body.style.paddingRight).toBe('');
  }, 15000);

  it('removes the Client dialog when the landing view unmounts', () => {
    const { unmount } = renderLanding();
    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    expect(document.body.querySelector('dialog.landing-dialog')).toBeInTheDocument();

    unmount();

    expect(document.body.querySelector('dialog.landing-dialog')).not.toBeInTheDocument();
  });

  it('reverses an in-flight Client close when the modal is reopened', async () => {
    renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });

    fireEvent.click(client);
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    fireEvent.click(client);

    const dialog = document.body.querySelector('dialog.landing-dialog');
    expect(dialog).toBeInTheDocument();
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 450));
    });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    await waitFor(() => expect(document.body.querySelector('dialog.landing-dialog')).not.toBeInTheDocument());
  });

  it('closes on Escape and backdrop clicks', async () => {
    renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });
    fireEvent.click(client);
    await waitFor(() => expect(document.body.querySelector('dialog')).not.toBeNull());
    const dialog = document.body.querySelector('dialog');
    if (!dialog) throw new Error('Expected the portaled role dialog to render.');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(client);
    await waitFor(() => expect(document.body.querySelector('dialog')).not.toBeNull());
    fireEvent.click(document.body.querySelector('dialog')!);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows a role-specific preview window on hover and keyboard focus', async () => {
    const { container } = renderLanding();
    const roleChoices = container.querySelector('[data-role-choices]');
    const clientButton = screen.getByRole('button', { name: 'Choose Client' });
    const freelancerButton = screen.getByRole('button', { name: 'Choose Freelancer' });
    if (!roleChoices) throw new Error('Expected the role choices to render.');

    fireEvent.mouseEnter(clientButton);
    expect(screen.getByRole('region', { name: 'Client role preview' })).toHaveTextContent(
      'How many pages should the website have?',
    );

    fireEvent.mouseEnter(freelancerButton);
    expect(await screen.findByRole('region', { name: 'Freelancer role preview' })).toHaveTextContent(
      'Who is writing the text for the website pages?',
    );

    fireEvent.mouseLeave(roleChoices);
    fireEvent.focus(clientButton);
    expect(await screen.findByRole('region', { name: 'Client role preview' })).toBeInTheDocument();
    expect(container.querySelector('#choose-role')?.querySelector('[data-keyboard-open="true"]')).toBeInTheDocument();
  });

  it('keeps visible role controls ready when focus changes', () => {
    const { container } = renderLanding();
    const options = container.querySelector<HTMLElement>('[data-role-options]')!;
    const stage = options.parentElement!;
    act(() => window.dispatchEvent(new Event('rhea:skip-role-reveal')));
    expect(options.dataset.controlsReady).toBe('true');
    fireEvent.focus(screen.getByRole('button', { name: 'Choose Freelancer' }));
    expect(stage.dataset.keyboardOpen).not.toBe('true');
    fireEvent.blur(screen.getByRole('button', { name: 'Choose Freelancer' }));
    expect(options.dataset.controlsReady).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Choose Freelancer' }));
    expect(screen.getByRole('heading', { name: 'Freelancer sign in' })).toBeInTheDocument();
  });

  it('reveals role cards when they receive keyboard focus before their scroll phase', () => {
    const { container } = renderLanding();
    const options = container.querySelector<HTMLElement>('[data-role-options]');
    const intro = container.querySelector<HTMLElement>('[class*="intro"]');
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    if (!options || !intro || !clientCard) {
      throw new Error('Expected the role choices to render.');
    }

    expect(options.style.opacity).toBe('0');
    fireEvent.focus(screen.getByRole('button', { name: 'Choose Client' }));

    expect(options.style.opacity).toBe('1');
    expect(intro.style.opacity).toBe('0');
    expect(clientCard.style.getPropertyValue('--reveal-opacity')).toBe('1');
  });

  it('keeps the role pop-up open when the landing experience rerenders', async () => {
    const onSuccess = () => undefined;
    const { container, rerender } = renderLanding(onSuccess);

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
    const main = container.querySelector('main');
    if (!main) throw new Error('Expected the landing page to render.');
    fireEvent.pointerMove(main, { pointerType: 'mouse', clientX: 120, clientY: 100 });
    rerender(<LandingExperience onSuccess={onSuccess} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close client sign in' })).toBeInTheDocument();
  });

  it('opens and closes the Freelancer authentication dialog in place', async () => {
    renderLanding();
    const freelancer = screen.getByRole('button', { name: 'Choose Freelancer' });
    fireEvent.click(freelancer);
    expect(routerPushMock).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toHaveClass('max-w-5xl');
    expect(screen.getByRole('heading', { name: 'Freelancer sign in' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Continue as guest/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close freelancer sign in' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(freelancer);
  });

  it('can reopen the client dialog after closing the freelancer dialog', async () => {
    renderLanding();
    fireEvent.click(screen.getByRole('button', { name: 'Choose Freelancer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close freelancer sign in' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(document.body.querySelectorAll('dialog')).toHaveLength(1);
  });

  it('updates the live receipt when a chapter receives keyboard focus', async () => {
    const { container } = renderLanding();
    const chapters = Array.from(container.querySelectorAll<HTMLElement>('[data-story-step]'));
    fireEvent.focusIn(chapters[1]);

    expect(await screen.findByText('“Make it feel welcoming.”')).toBeInTheDocument();
  });

});
