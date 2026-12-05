// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { ChecklistOption } from '@/lib/schemas';
import { CompareView } from '@/components/stage/CompareView';
import { CostPanel, RateControl } from '@/components/stage/CostPanel';
import { useRheaStore } from '@/lib/store';

afterEach(() => {
  cleanup();
  useRheaStore.setState({ rate: null });
});

const options: [ChecklistOption, ChecklistOption] = [
  { id: 'A', title: 'Simple', time: 'Draft estimate', work: 'Example only', cost: 'Not priced', effort: 1, typicalHours: [1, 3], hoursVerified: false, preview: { component: 'nav', props: { variant: 'simple', items: 5, dropdown: false } } },
  { id: 'B', title: 'Dropdown', time: 'Draft estimate', work: 'Example only', cost: 'Not priced', effort: 2, typicalHours: [3, 6], hoursVerified: false, preview: { component: 'nav', props: { variant: 'dropdown', items: 5, dropdownOn: 'Services', subItems: 4 } } },
];

describe('comparison and rate display', () => {
  it('shows both live examples, hours, difference, choose and independent unpin controls', () => {
    const unpin = vi.fn();
    const choose = vi.fn();
    render(<CompareView options={options} onUnpin={unpin} onChoose={choose} />);
    expect(screen.getByRole('region', { name: 'Option A comparison' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Option B comparison' })).toBeInTheDocument();
    expect(screen.getByText('Option B takes about 2 to 3 more hours than Option A.')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Unpin' })[1]);
    expect(unpin).toHaveBeenCalledWith('B');
    fireEvent.click(screen.getAllByRole('button', { name: 'Choose this' })[0]);
    expect(choose).toHaveBeenCalledWith(options[0]);
  });

  it('never shows money without a valid stored rate', () => {
    const { rerender } = render(<CostPanel option={options[0]} />);
    expect(screen.queryByText(/Estimate, not a quote/)).not.toBeInTheDocument();
    useRheaStore.getState().setRate({ currency: 'USD', hourly: 10 });
    rerender(<CostPanel option={options[0]} />);
    expect(screen.getByText(/Estimate:/)).toBeInTheDocument();
    expect(screen.getByText(/Not a quote/)).toBeInTheDocument();
  });

  it('shows an inline error and does not save an invalid rate', () => {
    render(<RateControl />);
    fireEvent.click(screen.getByRole('button', { name: 'Freelancer rate (demo)' }));
    fireEvent.change(screen.getByLabelText('Hourly rate'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save rate' }));
    expect(screen.getByRole('alert')).toHaveTextContent('greater than 0');
    expect(useRheaStore.getState().rate).toBeNull();
  });
});
