// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ProposalEditor, scrollCanvasSection } from './ProposalEditor';
import { priceRange } from '@/lib/freelancer-estimate';
import { enhancementHours, preset, type DesignContext } from '@/lib/design-proposal';

const context: DesignContext = { sections: ['hero'], pages: ['Home'], evidence: [], noMotion: false };
const rate = { amount: 1000, currency: 'INR' as const };
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function Harness() {
  const [proposal, setProposal] = useState(preset(0, context));
  const extra = enhancementHours(proposal, 0, context);
  return <><ProposalEditor value={proposal} onChange={setProposal} disabled={false} level={0} context={context} originalLevel={0} rate={rate} pricing={{ design: priceRange([1 + extra[0], 3 + extra[1]], rate), extra: priceRange(extra, rate), project: priceRange([10 + extra[0], 20 + extra[1]], rate) }} /><output data-testid="proposal-hours">{enhancementHours(proposal, 0, context).join('–')}</output></>;
}

describe('component-based design playground', () => {
  it('selects a component on the canvas and updates the proposed design and effort', () => {
    const { container } = render(<Harness/>);
    fireEvent.click(screen.getByRole('button', { name: 'Edit Hero on canvas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hero: Immersive' }));
    expect(container.querySelector('[data-hero]')).toHaveAttribute('data-hero', 'editorial');
    expect(screen.getByTestId('proposal-hours')).toHaveTextContent('1.5–3');
    fireEvent.click(screen.getByRole('button', { name: /^Original$/ }));
    expect(container.querySelector('[data-hero]')).toHaveAttribute('data-hero', 'center');
    expect(screen.getByRole('button', { name: 'Hero: Immersive' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /^Edit$/ }));
    expect(container.querySelector('[data-hero]')).toHaveAttribute('data-hero', 'editorial');
    expect(screen.getByTestId('proposal-hours')).toHaveTextContent('1.5–3');
  });
  it('adds, reorders and removes optional sections without charging inactive options', () => {
    const { container } = render(<Harness/>);
    const inspector = screen.getByRole('complementary', { name: 'Visual design inspector' });
    fireEvent.click(within(inspector).getByRole('button', { name: 'Add Gallery section' }));
    expect(container.querySelector('[data-section="gallery"]')).toBeInTheDocument();
    expect(screen.getByTestId('proposal-hours')).toHaveTextContent('1.5–3');
    fireEvent.click(within(inspector).getByRole('button', { name: 'Gallery: Mosaic' }));
    expect(screen.getByTestId('proposal-hours')).toHaveTextContent('2.5–5');
    fireEvent.click(within(inspector).getByRole('button', { name: 'Move section up' }));
    expect([...container.querySelectorAll('[data-section]')].map(el => el.getAttribute('data-section'))).toEqual(['nav','gallery','hero','footer']);
    fireEvent.click(within(inspector).getByRole('button', { name: /^Remove$/ }));
    expect(container.querySelector('[data-section="gallery"]')).not.toBeInTheDocument();
    expect(screen.getByTestId('proposal-hours')).toHaveTextContent('0–0');
  });
  it('changes the live device and appearance with visual controls', () => {
    const { container } = render(<Harness/>);
    const inspector = screen.getByRole('complementary', { name: 'Visual design inspector' });
    fireEvent.click(screen.getByRole('button', { name: 'mobile' }));
    expect(container.querySelector('[data-device-mode]')).toHaveAttribute('data-device-mode', 'mobile');
    fireEvent.click(within(inspector).getByRole('button', { name: /Appearance/ }));
    fireEvent.click(within(inspector).getByRole('button', { name: /^Glass$/ }));
    expect(container.querySelector('[data-surface]')).toHaveAttribute('data-surface', 'glass');
    expect(screen.getByTestId('proposal-hours')).toHaveTextContent('1–2');
    fireEvent.click(screen.getByRole('button', { name: /^Preview$/ }));
    expect(screen.queryByRole('button', { name: 'Edit Hero on canvas' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});

describe('fullscreen editing and scoped navigation', () => {
  it('preserves edits, device choice and live totals across fullscreen and exit', () => {
    const { container } = render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Hero: Immersive' }));
    fireEvent.click(screen.getByRole('button', { name: 'mobile' }));
    const website = container.querySelector('[data-hero]');
    const inlineWorkspace = screen.getByRole('region', { name: 'Design workspace' });
    expect(inlineWorkspace.tagName).toBe('DIV');
    expect(inlineWorkspace).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Open fullscreen workspace' }));
    const dialog = screen.getByRole('dialog', { name: 'Design workspace' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toBe(inlineWorkspace);
    expect(screen.getByTestId('proposal-hours')).toHaveAttribute('inert');
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(container.querySelector('[data-hero]')).toBe(website);
    expect(website).toHaveAttribute('data-device-mode', 'mobile');
    expect(screen.getByTestId('studio-live-extra')).toHaveTextContent('₹1,500 – ₹3,000');
    expect(screen.getByTestId('studio-live-design')).toHaveTextContent('₹2,500 – ₹6,000');
    expect(screen.getByTestId('studio-live-project')).toHaveTextContent('₹11,500 – ₹23,000');
    fireEvent.click(screen.getByRole('button', { name: 'Hero: Minimal' }));
    expect(screen.getByTestId('studio-live-extra')).toHaveTextContent('₹0 – ₹0');
    fireEvent.click(screen.getByRole('button', { name: 'Exit fullscreen' }));
    expect(screen.getByRole('region', { name: 'Design workspace' })).toHaveAttribute('data-expanded', 'false');
    expect(container.querySelector('[data-hero]')).toBe(website);
    expect(website).toHaveAttribute('data-hero', 'center');
    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.overflow).toBe('');
    expect(screen.getByTestId('proposal-hours')).not.toHaveAttribute('inert');
  });
  it('returns to the same visible inline editor on Escape', () => {
    render(<Harness />);
    const workspace = screen.getByRole('region', { name: 'Design workspace' });
    fireEvent.click(screen.getByRole('button', { name: 'Open fullscreen workspace' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('region', { name: 'Design workspace' })).toBe(workspace);
    expect(workspace).toBeVisible();
    expect(screen.getByRole('button', { name: 'Open fullscreen workspace' })).toHaveFocus();
  });
  it('scrolls only the scaled canvas using the visible section coordinates', () => {
    const viewport = document.createElement('div');
    const target = document.createElement('div');
    target.dataset.section = 'footer';
    viewport.append(target);
    viewport.scrollTop = 180;
    vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect);
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ top: 414 } as DOMRect);
    scrollCanvasSection(viewport, 'footer');
    expect(viewport.scrollTop).toBe(488);
    scrollCanvasSection(viewport, 'appearance');
    expect(viewport.scrollTop).toBe(488);
  });
  it('reveals the corresponding canvas section when the inspector selects it', async () => {
    const { container } = render(<Harness />);
    const viewport = screen.getByTestId('design-canvas-viewport');
    const target = container.querySelector<HTMLElement>('[data-section="footer"]')!;
    vi.spyOn(viewport, 'getBoundingClientRect').mockReturnValue({ top: 100 } as DOMRect);
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ top: 440 } as DOMRect);
    fireEvent.click(within(screen.getByRole('complementary', { name: 'Visual design inspector' })).getByRole('button', { name: /Footer/ }));
    await waitFor(() => expect(viewport.scrollTop).toBe(334));
    expect(screen.getByRole('button', { name: 'Edit Footer on canvas' })).toHaveAttribute('aria-pressed', 'true');
  });
});
