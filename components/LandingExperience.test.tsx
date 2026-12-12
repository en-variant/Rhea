// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { LandingExperience } from './LandingExperience';
import type { AuthUser } from '@/lib/auth';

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
  it('starts the page at role choice and keeps the remaining sections in order', () => {
    const { container } = renderLanding();
    const sectionIds = Array.from(container.querySelectorAll('main > section'), (section) => section.id);

    expect(sectionIds).toEqual(['choose-role', 'how-it-works', 'thread-end', 'questions']);
    expect(screen.getByRole('link', { name: 'Rhea Notebook — home' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('link', { name: 'Get started' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'How it works' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Two sides. One shared understanding.' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Choose your side' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore the client experience' })).toHaveAttribute('href', '/client');
    expect(screen.getByRole('button', { name: 'Explore the freelancer experience' })).toBeInTheDocument();
    expect(container.querySelector('[data-thread-story-cards]')).toBeInTheDocument();
    expect(container.querySelector('[data-scroll-hint]')).toHaveTextContent('Scroll down');
    expect(container.querySelector('[data-thread-end]')).toHaveTextContent('See your path');
    const slider = container.querySelector('[data-rts]');
    expect(slider).toHaveAttribute('id', 'how-it-works');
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

  it('shows role-specific questions and opens a closable client login dialog', async () => {
    renderLanding();

    expect(screen.getByRole('heading', { name: 'Two sides. One shared understanding.' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(screen.getByText('How many pages should the website have?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('restores role cards after the sign-in dialog closes', async () => {
    const { container } = renderLanding();
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    if (!clientCard) throw new Error('Expected the Client role card to render.');

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Close client sign in' })).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));

    await waitFor(() => expect(clientCard.style.getPropertyValue('--reveal-opacity')).toBe('1'));
    expect(clientCard.style.getPropertyValue('--card-pointer-events')).toBe('auto');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Try the demo' })).toBeEnabled();
  });

  it('opens and closes the portaled modal ten times for both roles', async () => {
    const { container } = renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });
    const freelancer = screen.getByRole('button', { name: 'Choose Freelancer' });
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const isFreelancer = attempt % 2 === 1;
      const trigger = isFreelancer ? freelancer : client;
      fireEvent.click(trigger);
      await waitFor(() => {
        expect(screen.getByRole('heading', {
          name: isFreelancer ? 'Freelancer workspace is launching soon' : 'Client sign in',
        })).toBeInTheDocument();
      });
      expect(document.body.querySelector('dialog')).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', {
          name: isFreelancer ? 'Close freelancer launch notice' : 'Close client sign in',
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(document.activeElement).toBe(trigger);
    }
    expect(container.querySelector('.landing-dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.paddingRight).toBe('');
  }, 15000);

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

  it('opens the freelancer launch notice and routes its CTA to client sign-in', async () => {
    const onDemo = vi.fn();
    render(<LandingExperience onSuccess={() => undefined} onDemo={onDemo} />);

    fireEvent.click(screen.getByRole('button', { name: 'Choose Freelancer' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', {
        name: 'Freelancer workspace is launching soon',
      })).toBeInTheDocument();
    });
    const notice = screen.getByRole('dialog');
    expect(notice).toHaveClass('max-w-xl');
    expect(notice.querySelector('[data-freelancer-reveal]')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Continue as client' }));
    expect(screen.getByRole('dialog')).toHaveClass('max-w-5xl');
    expect(notice.querySelector('[data-freelancer-reveal]')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));
    expect(onDemo).toHaveBeenCalledOnce();
  });

  it('ripples from the pointer position and the center on keyboard activation', async () => {
    const { container } = renderLanding();
    const card = container.querySelector<HTMLElement>('[data-role="client"]');
    if (!card) throw new Error('Expected the Client role card to render.');
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      top: 20,
      width: 100,
      height: 80,
      right: 110,
      bottom: 100,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent.pointerDown(card, {
      pointerType: 'touch',
      button: 0,
      clientX: 35,
      clientY: 45,
    });
    fireEvent.pointerDown(card, {
      pointerType: 'pen',
      button: 0,
      clientX: 60,
      clientY: 60,
    });
    let ripples = card.querySelectorAll('[data-role-ripple]');
    expect(ripples).toHaveLength(2);
    expect(ripples[0]).toHaveStyle({
      '--ripple-x': '25px',
      '--ripple-y': '25px',
    });

    fireEvent.keyDown(screen.getByRole('button', { name: 'Choose Client' }), {
      key: 'Enter',
    });
    ripples = card.querySelectorAll('[data-role-ripple]');
    expect(ripples).toHaveLength(3);
    expect(ripples[2]).toHaveStyle({
      '--ripple-x': '50px',
      '--ripple-y': '40px',
    });

    fireEvent.keyDown(screen.getByRole('button', { name: 'Choose Client' }), {
      key: ' ',
    });
    expect(card.querySelectorAll('[data-role-ripple]')).toHaveLength(4);

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Sign in' }), {
      pointerType: 'mouse',
      button: 0,
      clientX: 1,
      clientY: 1,
    });
    expect(card.querySelectorAll('[data-role-ripple]')).toHaveLength(4);

    fireEvent(ripples[0], new Event('animationend', { bubbles: true }));
    await waitFor(() => expect(card.querySelectorAll('[data-role-ripple]')).toHaveLength(3));
  });

  it('updates the live receipt when a chapter receives keyboard focus', async () => {
    const { container } = renderLanding();
    const chapters = Array.from(container.querySelectorAll<HTMLElement>('[data-story-step]'));
    fireEvent.focusIn(chapters[1]);

    expect(await screen.findByText('“Make it feel welcoming.”')).toBeInTheDocument();
  });

});
