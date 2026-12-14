// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { NextStepMorphButton } from './NextStepMorphButton';

afterEach(cleanup);

describe('NextStepMorphButton', () => {
  it('locks the resting width through pointer leave while focused', () => {
    render(<NextStepMorphButton onClick={vi.fn()} />);

    const button = screen.getByRole('button', {
      name: 'Next: choose pages and sections',
    });
    const wrapper = button.parentElement;
    expect(wrapper).not.toBeNull();
    Object.defineProperty(button, 'offsetWidth', {
      configurable: true,
      value: 212,
    });

    fireEvent.focus(button);
    fireEvent.mouseEnter(wrapper!);
    fireEvent.mouseLeave(wrapper!);

    expect(wrapper).toHaveStyle({ minWidth: '212px' });
    expect(button).toHaveAccessibleName('Next: choose pages and sections');

    fireEvent.blur(button);
    expect(wrapper).not.toHaveStyle({ minWidth: '212px' });
  });
});
