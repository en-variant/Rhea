// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { InteractiveEffects } from './InteractiveEffects';

afterEach(cleanup);

describe('InteractiveEffects', () => {
  it('does not add global hover, tilt, ripple, or cloned-arrow effects', () => {
    render(<><InteractiveEffects /><button type="button">Continue</button></>);
    expect(document.querySelector('.rhea-interactive-ripple-layer')).toBeNull();
    expect(document.querySelector('.rhea-interactive-arrow-clone')).toBeNull();
    expect(document.querySelector('button')?.hasAttribute('data-interactive-kind')).toBe(false);
  });
});
