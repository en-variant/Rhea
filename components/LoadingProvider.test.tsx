// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoadingProvider, useLoading } from './LoadingProvider';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function LoadingProbe() {
  const { isLoading, isInlineLoading, startLoading, stopLoading, withLoader } = useLoading();
  const rejectTaskRef = useRef<((error: Error) => void) | null>(null);

  return (
    <div>
      <output data-testid="loading-state">
        {`${isLoading}:${isInlineLoading}`}
      </output>
      <button
        type="button"
        onClick={() => startLoading(['Preparing', 'Almost ready'], 0, 'inline')}
      >
        Start inline
      </button>
      <button type="button" onClick={() => stopLoading('inline')}>
        Stop inline
      </button>
      <button
        type="button"
        onClick={() => {
          void withLoader(
            () => new Promise<never>((_, reject) => {
              rejectTaskRef.current = reject;
            }),
            ['Preparing', 'Almost ready'],
            0,
            'inline',
          ).catch(() => undefined);
        }}
      >
        Run failing task
      </button>
      <button
        type="button"
        onClick={() => {
          void withLoader(
            Promise.resolve(),
            ['Preparing', 'Almost ready'],
            120,
            'inline',
          );
        }}
      >
        Run short task
      </button>
      <button
        type="button"
        onClick={() => rejectTaskRef.current?.(new Error('expected failure'))}
      >
        Reject task
      </button>
    </div>
  );
}

describe('LoadingProvider', () => {
  it('reference-counts overlapping loads and releases them one at a time', () => {
    render(
      <LoadingProvider>
        <LoadingProbe />
      </LoadingProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Start inline' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start inline' }));
    expect(screen.getByTestId('loading-state')).toHaveTextContent('true:true');

    fireEvent.click(screen.getByRole('button', { name: 'Stop inline' }));
    expect(screen.getByTestId('loading-state')).toHaveTextContent('true:true');

    fireEvent.click(screen.getByRole('button', { name: 'Stop inline' }));
    expect(screen.getByTestId('loading-state')).toHaveTextContent('false:false');
  });

  it('cleans up inline loading when a wrapped task rejects', async () => {
    render(
      <LoadingProvider>
        <LoadingProbe />
      </LoadingProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run failing task' }));
    expect(screen.getByTestId('loading-state')).toHaveTextContent('true:true');

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Reject task' }));
    });

    await waitFor(() => {
      expect(screen.getByTestId('loading-state')).toHaveTextContent('false:false');
    });
  });

  it('keeps a short wrapped task visible for its minimum display time', async () => {
    vi.useFakeTimers();
    render(
      <LoadingProvider>
        <LoadingProbe />
      </LoadingProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Run short task' }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId('loading-state')).toHaveTextContent('true:true');

    await act(async () => {
      vi.advanceTimersByTime(119);
    });
    expect(screen.getByTestId('loading-state')).toHaveTextContent('true:true');

    await act(async () => {
      vi.advanceTimersByTime(1);
      await Promise.resolve();
    });
    expect(screen.getByTestId('loading-state')).toHaveTextContent('false:false');
  });
});
