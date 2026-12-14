// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useState } from 'react';
import { PercentageSelector } from './PercentageSelector';

const reducedMotion = { value: false };

vi.mock('motion/react', async (importOriginal) => ({
  ...await importOriginal<typeof import('motion/react')>(),
  useReducedMotion: () => reducedMotion.value,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  reducedMotion.value = false;
});

function ControlledSelector() {
  const [value, setValue] = useState(30);
  return <PercentageSelector value={value} onChange={setValue} />;
}

describe('PercentageSelector', () => {
  it('counts from zero and replays when the selected option is clicked again', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    render(<ControlledSelector />);
    fireEvent.click(screen.getByRole('radio', { name: '45%' }));

    expect(screen.getByRole('radio', { name: '0%' })).toHaveTextContent('0%');
    act(() => frames.shift()?.(performance.now() + 520));
    expect(screen.getByRole('radio', { name: '45%' })).toHaveTextContent('45%');

    fireEvent.click(screen.getByRole('radio', { name: '45%' }));
    expect(screen.getByRole('radio', { name: '0%' })).toHaveTextContent('0%');
    act(() => frames.shift()?.(performance.now() + 520));
    expect(screen.getByRole('radio', { name: '45%' })).toHaveTextContent('45%');
  });

  it('jumps to the selected value when reduced motion is enabled', () => {
    reducedMotion.value = true;
    render(<ControlledSelector />);

    fireEvent.click(screen.getByRole('radio', { name: '60%' }));

    expect(screen.getByRole('radio', { name: '60%' })).toHaveTextContent('60%');
  });
});
