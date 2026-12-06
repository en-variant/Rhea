// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BackgroundMedia } from './BackgroundMedia';

function configureBrowser({
  reducedMotion = false,
  saveData = false,
  width = 1280,
}: {
  reducedMotion?: boolean;
  saveData?: boolean;
  width?: number;
} = {}) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === '(prefers-reduced-motion: reduce)' && reducedMotion,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value: { saveData, addEventListener: vi.fn(), removeEventListener: vi.fn() },
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  Reflect.deleteProperty(navigator, 'connection');
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
});

describe('BackgroundMedia', () => {
  it('uses the animated CSS and SVG artwork when video is not enabled', () => {
    configureBrowser();
    render(<BackgroundMedia videoEnabled={false} />);

    expect(screen.getByTestId('background-artwork')).toBeInTheDocument();
    expect(screen.queryByTestId('background-video')).not.toBeInTheDocument();
  });

  it.each([
    ['reduced motion', { reducedMotion: true }],
    ['data saver', { saveData: true }],
    ['a viewport under 700px', { width: 699 }],
  ])('shows only the poster with %s', (_label, preferences) => {
    configureBrowser(preferences);
    render(<BackgroundMedia videoEnabled />);

    expect(screen.getByTestId('background-poster')).toBeInTheDocument();
    expect(screen.queryByTestId('background-video')).not.toBeInTheDocument();
    expect(screen.queryByTestId('background-artwork')).not.toBeInTheDocument();
  });

  it('keeps the SVG fallback static by showing the poster for reduced motion', () => {
    configureBrowser({ reducedMotion: true });
    render(<BackgroundMedia videoEnabled={false} />);

    expect(screen.getByTestId('background-poster')).toBeInTheDocument();
    expect(screen.queryByTestId('background-artwork')).not.toBeInTheDocument();
  });

  it('falls back to the poster when video loading fails', () => {
    configureBrowser();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    render(<BackgroundMedia videoEnabled />);

    const video = screen.getByTestId('background-video');
    expect(video).toHaveAttribute('autoplay');
    expect(video).toHaveProperty('muted', true);
    expect(video).toHaveAttribute('loop');
    expect(video).toHaveAttribute('playsinline');
    expect(Array.from(video.querySelectorAll('source')).map((source) => source.type)).toEqual([
      'video/webm',
      'video/mp4',
    ]);

    fireEvent.error(video);
    expect(screen.queryByTestId('background-video')).not.toBeInTheDocument();
    expect(screen.getByTestId('background-poster')).toBeInTheDocument();
  });

  it('pauses the video when the document becomes hidden', () => {
    configureBrowser();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    render(<BackgroundMedia videoEnabled />);

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(pause).toHaveBeenCalled();
  });
});
