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
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    if (Component === YourSiteSoFar) {
      await waitFor(() => expect(button).toHaveAccessibleName('Saved!'));
      expect(button.querySelector('.animate-tick-pop')).toBeInTheDocument();
      fireEvent.click(button);
      await waitFor(() => expect(click).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(button).toHaveAccessibleName('Saved!'));
    } else {
      await waitFor(() => expect(button.querySelector('.rhea-download-arrow')).toBeInTheDocument());
      const arrow = button.querySelector('.rhea-download-arrow');
      fireEvent.click(button);
      await waitFor(() => expect(button.querySelector('.rhea-download-arrow')).not.toBe(arrow));
      expect(click).toHaveBeenCalledTimes(2);
      expect(button).toHaveAccessibleName('Download picture');
    }
  });

  it('crossfades colour and view controls while staggering status rows', () => {
    render(<YourSiteSoFar analysis={analyze('Build a website.', 'website')} answers={[]} readOnly />);

    const colourButton = screen.getByRole('button', { name: 'Check without colour' });
    fireEvent.click(colourButton);
    expect(colourButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Check with colour' })).toBe(colourButton);
    expect(document.querySelector('.site-status-colour')).toHaveClass('grayscale', 'transition-all', 'duration-300');
    expect(colourButton.querySelectorAll('.animate-swatch-pop')).toHaveLength(3);

    const viewButton = screen.getByRole('button', { name: 'List view' });
    fireEvent.click(viewButton);
    const gridButton = screen.getByRole('button', { name: 'Grid view' });
    expect(gridButton).toBe(viewButton);
    expect(viewButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('list', { name: 'Site status list' })).toHaveClass('flex', 'flex-col');
    const rows = screen.getAllByRole('listitem');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toHaveClass('animate-view-reveal');
    expect(rows.map((row) => row.getAttribute('style'))).toContain('animation-delay: 35ms;');
    expect(viewButton.querySelector('svg rect')?.getAttribute('width')).toBe('13');
  });
});
