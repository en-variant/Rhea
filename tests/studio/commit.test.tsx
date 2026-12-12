// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/font/google', () => {
  const mk = () => () => ({ variable: '--mock-font' });
  return {
    DM_Serif_Display: mk(),
    Inter: mk(),
    Lora: mk(),
    Montserrat: mk(),
    Playfair_Display: mk(),
    Poppins: mk(),
    Source_Sans_3: mk(),
    Space_Grotesk: mk(),
  };
});

import { DesignTab } from '@/components/studio/DesignTab';
import { useDesignStore } from '@/lib/studio/store';

describe('Studio commit pipeline', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
    useDesignStore.getState().ensureSeeded(null, []);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', () => {});
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('dragging a slider for 60 input events commits once with 1 store action and 1 history entry', () => {
    const spy = vi.spyOn(useDesignStore.getState(), 'setTokenGroup');
    // Also spy via store.setState wrapper by counting setTokenGroup calls on getState()
    const origSetTokenGroup = useDesignStore.getState().setTokenGroup;
    let callCount = 0;
    useDesignStore.setState({
      setTokenGroup: (...args) => {
        callCount += 1;
        return origSetTokenGroup(...args);
      },
    });

    render(<DesignTab openSection="gradient" onAnnounce={() => {}} />);

    const slider = screen.getByLabelText('Gradient angle') as HTMLInputElement;
    for (let i = 0; i < 60; i++) {
      const val = String((i * 5) % 360);
      fireEvent.input(slider, { target: { value: val } });
    }

    expect(callCount).toBe(0);
    expect(useDesignStore.getState().history.length).toBe(0);

    slider.value = '180';
    fireEvent.pointerUp(slider);

    expect(callCount).toBe(1);
    expect(useDesignStore.getState().history.length).toBe(1);
    expect(useDesignStore.getState().doc!.tokens.gradient.angle).toBe(180);
    spy.mockRestore();
  });
});
