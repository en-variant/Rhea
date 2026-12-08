// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { toPng } from 'html-to-image';
import { SiteCanvas } from '@/components/canvas/SiteCanvas';
import { YourSiteSoFar } from '@/components/stage/YourSiteSoFar';
import { analyze } from '@/lib/engine';

vi.mock('html-to-image', () => ({ toPng: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Picture download feedback', () => {
  it.each([SiteCanvas, YourSiteSoFar])('animates only after an image download starts, and replays', async (Component) => {
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
    vi.mocked(toPng).mockResolvedValue('data:image/png;base64,abc');
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    render(<Component analysis={analyze('Build a website.', 'website')} answers={[]} readOnly />);
    const button = screen.getByRole('button', { name: 'Download picture' });
    expect(button.querySelector('.rhea-download-arrow')).not.toBeInTheDocument();
    fireEvent.click(button);
    await waitFor(() => expect(button.querySelector('.rhea-download-arrow')).toBeInTheDocument());
    const arrow = button.querySelector('.rhea-download-arrow');
    fireEvent.click(button);
    await waitFor(() => expect(button.querySelector('.rhea-download-arrow')).not.toBe(arrow));
    expect(click).toHaveBeenCalledTimes(2);
    expect(button).toHaveAccessibleName('Download picture');
  });
});
