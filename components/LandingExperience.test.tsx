// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { LandingExperience } from './LandingExperience';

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
  it('orders the welcome, role choice, receipt, and story as a connected scroll journey', () => {
    const { container } = render(<LandingExperience onSuccess={() => undefined} />);
    const sectionIds = Array.from(container.querySelectorAll('main > section'), (section) => section.id);

    expect(sectionIds).toEqual(['welcome', 'choose-role', 'receipt', 'how-it-works', 'questions']);
  });

  it('does not render the decorative scroll thread', () => {
    const { container } = render(<LandingExperience onSuccess={() => undefined} />);
    expect(container.querySelector('.rhea-scroll-thread')).not.toBeInTheDocument();
  });

  it('shows role-specific questions and opens a closable client login dialog', () => {
    render(<LandingExperience onSuccess={() => undefined} />);

    expect(screen.getByRole('heading', { name: 'Welcome to Rhea Notebooke' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(screen.getByText('How many pages should the website have?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close client sign in' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a role-specific preview window on hover and keyboard focus', async () => {
    const { container } = render(<LandingExperience onSuccess={() => undefined} />);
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
  });

  it('keeps the role pop-up open when the landing experience rerenders', () => {
    const onSuccess = () => undefined;
    const { container, rerender } = render(<LandingExperience onSuccess={onSuccess} />);

    fireEvent.click(screen.getByRole('button', { name: 'Choose Client' }));
    const main = container.querySelector('main');
    if (!main) throw new Error('Expected the landing page to render.');
    fireEvent.pointerMove(main, { pointerType: 'mouse', clientX: 120, clientY: 100 });
    rerender(<LandingExperience onSuccess={onSuccess} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close client sign in' })).toBeInTheDocument();
  });

  it('offers the client demo from the freelancer launch notice', () => {
    render(<LandingExperience onSuccess={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Choose Freelancer' }));
    expect(screen.getByRole('heading', { name: 'Launching Soon' })).toBeInTheDocument();
    expect(screen.getByText('Who is writing the text for the website pages?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close freelancer notice' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Choose Freelancer' }));
    fireEvent.click(screen.getByRole('button', { name: 'View the Client demo' }));
    expect(screen.getByRole('heading', { name: 'Client sign in' })).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: /Client Demo/ })).toBeInTheDocument();
  });

  it('updates the live receipt when a chapter receives keyboard focus', async () => {
    const { container } = render(<LandingExperience onSuccess={() => undefined} />);
    const chapters = Array.from(container.querySelectorAll<HTMLElement>('[data-story-step]'));
    fireEvent.focusIn(chapters[1]);

    expect(await screen.findByText('“Make it feel welcoming.”')).toBeInTheDocument();
  });

  it('activates the water cursor for mouse movement and hides it on pointer leave', () => {
    const { container } = render(<LandingExperience onSuccess={() => undefined} />);
    const main = container.querySelector('main');
    const lens = container.querySelector('.rhea-glass-cursor');
    const trail = container.querySelector('.rhea-water-trail');

    if (!main || !lens || !trail) {
      throw new Error('Expected the landing cursor elements to render.');
    }

    fireEvent.pointerMove(main, { pointerType: 'mouse', clientX: 120, clientY: 100 });
    expect(lens).toHaveClass('rhea-glass-cursor--active');
    expect(trail).toHaveClass('rhea-water-trail--active');

    fireEvent.pointerLeave(main);
    expect(lens).not.toHaveClass('rhea-glass-cursor--active');
    expect(trail).not.toHaveClass('rhea-water-trail--active');
  });
});
