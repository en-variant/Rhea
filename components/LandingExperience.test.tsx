// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { LandingExperience } from './LandingExperience';
import type { AuthUser } from '@/lib/auth';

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
  vi.restoreAllMocks();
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
    expect(screen.getByRole('button', { name: 'Explore the client experience' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore the freelancer experience' })).toBeInTheDocument();
    expect(container.querySelector('[data-thread-story-cards]')).toBeInTheDocument();
    expect(container.querySelector('[data-scroll-hint]')).toHaveTextContent('Scroll down');
    expect(container.querySelector('[data-thread-end]')).toHaveTextContent('See your path');
    expect(container.querySelector('[data-pencil-underline]')).not.toBeInTheDocument();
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
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(screen.getByText('How many pages should the website have?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('restores role cards after the sign-in dialog closes', async () => {
    const { container } = renderLanding();
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    const freelancerCard = container.querySelector<HTMLElement>('[data-role="freelancer"]');
    if (!clientCard) throw new Error('Expected the Client role card to render.');
    if (!freelancerCard) throw new Error('Expected the Freelancer role card to render.');
    const bounds = () => new DOMRect(0, 0, 320, 220);
    vi.spyOn(clientCard, 'getBoundingClientRect').mockImplementation(bounds);
    vi.spyOn(freelancerCard, 'getBoundingClientRect').mockImplementation(bounds);

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    fireEvent.click(await screen.findByRole(
      'button',
      { name: 'Close client sign in' },
      { timeout: 5000 },
    ));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument(), {
      timeout: 3000,
    });
    await waitFor(() => expect(clientCard.style.getPropertyValue('--reveal-opacity')).toBe('1'));
    expect(clientCard.style.getPropertyValue('--card-pointer-events')).toBe('auto');
    expect(clientCard.style.position).toBe('');
    expect(clientCard.style.width).toBe('');
    expect(clientCard.style.height).toBe('');
    expect(clientCard.style.transform).toBe('');
    expect(freelancerCard.style.pointerEvents).toBe('');
    expect(freelancerCard.style.opacity).toBe('');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Try the demo' })).toBeEnabled();
  }, 10000);

  it('opens and closes the portaled modal ten times for both roles', async () => {
    document.body.style.overflow = 'clip';
    document.body.style.pointerEvents = 'auto';
    const { container } = renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });
    const freelancer = screen.getByRole('button', { name: 'Choose Freelancer' });
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const isFreelancer = attempt % 2 === 1;
      const trigger = isFreelancer ? freelancer : client;
      fireEvent.click(trigger);
      expect(screen.getByRole('heading', {
        name: isFreelancer ? 'Freelancer workspace is launching soon' : 'Client sign in',
      })).toBeInTheDocument();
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
    expect(document.body.style.overflow).toBe('clip');
    expect(document.body.style.paddingRight).toBe('');
    expect(document.body.style.pointerEvents).toBe('auto');
    document.body.style.overflow = '';
    document.body.style.pointerEvents = '';
  }, 15000);

  it.each([
    ['Client', 'Client sign in'],
    ['Freelancer', 'Freelancer workspace is launching soon'],
  ])('advances to the %s screen if its card animation never completes', async (role, heading) => {
    const { container } = renderLanding();
    const cards = container.querySelectorAll<HTMLElement>('[data-role]');
    cards.forEach((card) => {
      vi.spyOn(card, 'getBoundingClientRect').mockImplementation(
        () => new DOMRect(0, 0, 320, 220),
      );
    });
    const animation = gsap.timeline({ paused: true });
    const flipFrom = vi.spyOn(Flip, 'from').mockReturnValue(animation);

    fireEvent.click(screen.getByRole('button', { name: `Choose ${role}` }));
    expect(await screen.findByRole('heading', { name: heading }, { timeout: 3000 }))
      .toBeInTheDocument();

    flipFrom.mockRestore();
  }, 5000);

  it('restores a card when Escape is pressed during its expansion', () => {
    const { container } = renderLanding();
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    const freelancerCard = container.querySelector<HTMLElement>('[data-role="freelancer"]');
    if (!clientCard || !freelancerCard) throw new Error('Expected both role cards.');
    vi.spyOn(clientCard, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, 320, 220),
    );
    vi.spyOn(freelancerCard, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 0, 320, 220),
    );
    vi.spyOn(Flip, 'from').mockReturnValue(gsap.timeline({ paused: true }));

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(clientCard.style.position).toBe('');
    expect(clientCard.style.width).toBe('');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('resets the card and closes the dialog if its return animation fails', async () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Flip, 'getState').mockImplementation(() => {
      throw new Error('Unable to capture card state.');
    });
    const { container } = renderLanding();
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    if (!clientCard) throw new Error('Expected the Client role card.');

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Close client sign in' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(clientCard.style.position).toBe('');
    expect(clientCard.style.width).toBe('');
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.pointerEvents).toBe('');
    expect(warning).toHaveBeenCalledOnce();
  });

  it('closes on Escape and backdrop clicks', async () => {
    renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });
    fireEvent.click(client);
    const dialog = document.body.querySelector('dialog');
    if (!dialog) throw new Error('Expected the portaled role dialog to render.');
    fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(client);
    fireEvent.click(document.body.querySelector('dialog')!);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes on browser back and resets the role-card transition', async () => {
    const { container } = renderLanding();
    const clientCard = container.querySelector<HTMLElement>('[data-role="client"]');
    if (!clientCard) throw new Error('Expected the Client role card to render.');

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    await screen.findByRole('button', { name: 'Close client sign in' });
    window.history.back();

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(clientCard.style.position).toBe('');
    expect(clientCard.style.width).toBe('');
  });

  it('ignores a rapid second card click and allows the other role after closing', async () => {
    renderLanding();
    const client = screen.getByRole('button', { name: 'Choose Client' });
    fireEvent.click(client);
    fireEvent.click(client);

    expect(await screen.findByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(document.body.querySelectorAll('dialog')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Choose Freelancer' }));
    expect(await screen.findByRole('heading', {
      name: 'Freelancer workspace is launching soon',
    })).toBeInTheDocument();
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

  it('keeps the role pop-up open when the landing experience rerenders', () => {
    const onSuccess = () => undefined;
    const { container, rerender } = renderLanding(onSuccess);

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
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
    expect(screen.getByRole('heading', {
      name: 'Freelancer workspace is launching soon',
    })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Continue as client' }));
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try the demo' }));
    expect(onDemo).toHaveBeenCalledOnce();
  });

  it('updates the live receipt when a chapter receives keyboard focus', async () => {
    const { container } = renderLanding();
    const chapters = Array.from(container.querySelectorAll<HTMLElement>('[data-story-step]'));
    fireEvent.focusIn(chapters[1]);

    expect(await screen.findByText('“Make it feel welcoming.”')).toBeInTheDocument();
  });

});
