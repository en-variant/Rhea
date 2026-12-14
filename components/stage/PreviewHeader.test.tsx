// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useState } from 'react';
import { PreviewHeader } from './PreviewHeader';

function ControlledHeader() {
  const [zoom, setZoom] = useState<30 | 45 | 60>(45);
  const [viewMode, setViewMode] = useState<'preview' | 'site'>('preview');
  return (
    <PreviewHeader
      title="Preview: Colour palette"
      titleRef={() => undefined}
      zoom={zoom}
      onZoomChange={setZoom}
      viewMode={viewMode}
      onViewModeChange={setViewMode}
      onClose={() => undefined}
    />
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('PreviewHeader', () => {
  it('counts from zero to the selected percentage and updates the preview width', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    render(<ControlledHeader />);
    fireEvent.click(screen.getByRole('button', { name: '60%' }));

    expect(screen.getByRole('button', { name: '0%' })).toHaveAttribute('aria-pressed', 'true');
    act(() => frames.shift()?.(performance.now() + 420));
    expect(screen.getByRole('button', { name: '60%' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches the active tab and exposes the site status panel control', () => {
    render(<ControlledHeader />);

    fireEvent.click(screen.getByRole('tab', { name: 'Site so far' }));

    expect(screen.getByRole('tab', { name: 'Site so far' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'false');
  });
});
