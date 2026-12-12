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
import { Inspector } from '@/components/studio/Inspector';
import { Shelf } from '@/components/studio/Shelf';
import { useDesignStore } from '@/lib/studio/store';

describe('Studio Inspector and Shelf', () => {
  beforeEach(() => {
    useDesignStore.getState().clearAll();
    useDesignStore.getState().ensureSeeded(null, []);
  });

  afterEach(() => cleanup());

  it('shows inline error on invalid hex and keeps the previous valid value', () => {
    render(<DesignTab openSection="colors" onAnnounce={() => {}} />);
    const prevPrimary = useDesignStore.getState().doc!.tokens.colors.primary;

    const hexInput = screen.getByLabelText('Primary hex');
    fireEvent.change(hexInput, { target: { value: 'not-a-hex' } });

    expect(screen.getByRole('alert').textContent).toContain('Enter #RGB or #RRGGBB.');
    expect(useDesignStore.getState().doc!.tokens.colors.primary).toBe(prevPrimary);
  });

  it('prevents gradient from going below 2 stops or above 3 stops', () => {
    render(<DesignTab openSection="gradient" onAnnounce={() => {}} />);

    // Starts at 2 stops -> Remove stop buttons disabled
    const remove1 = screen.getByRole('button', { name: 'Remove stop 1' }) as HTMLButtonElement;
    expect(remove1.disabled).toBe(true);

    // Add 3rd stop
    const addStop = screen.getByRole('button', { name: /Add stop/i }) as HTMLButtonElement;
    expect(addStop.disabled).toBe(false);
    fireEvent.click(addStop);

    expect(useDesignStore.getState().doc!.tokens.gradient.stops).toHaveLength(3);
    expect(addStop.disabled).toBe(true);
  });

  it('disables Add at maximum count with reason text', () => {
    const activePage = useDesignStore.getState().doc!.pages[0];
    render(
      <Shelf
        activePage={activePage}
        storageTooLarge={false}
        onAdd={() => {}}
      />,
    );

    const addHeader = screen.getByRole('button', { name: 'Add Header' }) as HTMLButtonElement;
    expect(addHeader.disabled).toBe(true);
    expect(screen.getByText('Only one header per page')).toBeTruthy();
  });

  it('restores block and its exact position after Delete then Undo', () => {
    const store = useDesignStore.getState();
    const pageId = store.doc!.pages[0].id;
    const added = store.addBlock(pageId, 'text');
    expect(added.ok).toBe(true);
    if (!added.ok) return;

    const beforeIds = useDesignStore.getState().doc!.pages[0].blocks.map((b) => b.id);
    const targetIdx = beforeIds.indexOf(added.data.id);

    store.selectBlock(added.data.id);
    render(
      <Inspector
        activeTab="block"
        onChangeTab={() => {}}
        onAnnounce={() => {}}
        onDeleteBlockWithToast={(pid, bid) => {
          useDesignStore.getState().removeBlock(pid, bid);
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(
      useDesignStore
        .getState()
        .doc!.pages[0].blocks.some((b) => b.id === added.data.id),
    ).toBe(false);

    useDesignStore.getState().undo();
    const restoredIds = useDesignStore.getState().doc!.pages[0].blocks.map((b) => b.id);
    expect(restoredIds).toEqual(beforeIds);
    expect(restoredIds[targetIdx]).toBe(added.data.id);
  });
});
