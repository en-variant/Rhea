// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { Nav } from '@/components/stage/examples/Nav';

const baseProps = { items: 5, variant: 'simple', dropdown: false };

afterEach(() => cleanup());

describe('navigation option example', () => {
  it.each([
    ['simple', { ...baseProps, variant: 'simple' }],
    ['dropdown', { ...baseProps, variant: 'dropdown', dropdownOn: 'Services', subItems: 4 }],
    ['mega', { items: 6, variant: 'mega', columns: 3, search: true }],
  ])('renders the requested number of nav choices for %s', (_name, props) => {
    const { container } = render(<Nav props={props} compact />);
    expect(container.querySelectorAll('[data-nav-item="true"]')).toHaveLength(props.items);
    expect(screen.getByText('Example of this option. Look and style are decided separately.')).toBeInTheDocument();
  });

  it.each(['simple', 'dropdown', 'mega'] as const)('has no axe violations for %s navigation', async (variant) => {
    const props: Record<string, string | number | boolean | string[]> = { items: 5, variant };
    if (variant === 'mega') Object.assign(props, { items: 6, columns: 3, search: true });
    if (variant === 'dropdown') Object.assign(props, { dropdownOn: 'Services', subItems: 4 });
    const { container } = render(<Nav props={props} compact />);
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('updates the active link without navigating out of the example', () => {
    render(<Nav props={baseProps} compact />);
    const link = screen.getByRole('link', { name: 'Example 1' });
    fireEvent.click(link);
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Active example link: Example 1')).toBeInTheDocument();
  });

  it('opens dropdown by click and supports Arrow Down and Escape focus return', () => {
    render(<Nav props={{ ...baseProps, variant: 'dropdown', dropdownOn: 'Services', subItems: 4 }} compact />);
    const trigger = screen.getByRole('button', { name: /Services/ });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('link', { name: 'Example subpage 1' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('link', { name: 'Example subpage 1' }), { key: 'Escape' });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the sample page present and closes the dropdown after selecting a subpage', () => {
    render(<Nav props={{ ...baseProps, variant: 'dropdown', dropdownOn: 'Services', subItems: 4 }} compact />);
    const trigger = screen.getByRole('button', { name: /Services/ });
    fireEvent.click(trigger);
    expect(screen.getByText('Explore the website.')).toBeVisible();
    const subpage = screen.getByRole('link', { name: 'Example subpage 2' });
    expect(trigger.parentElement).toContainElement(subpage);
    fireEvent.click(subpage);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Active example link: Subpage 2')).toBeVisible();
    expect(trigger).toHaveFocus();
  });

  it('does not leave submenu links behind when the mobile menu closes', () => {
    render(<Nav props={{ ...baseProps, variant: 'dropdown', dropdownOn: 'Services', subItems: 4 }} compact />);
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation links' }));
    fireEvent.click(screen.getByRole('button', { name: /Services/ }));
    expect(screen.getByRole('link', { name: 'Example subpage 1' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close navigation links' }));
    expect(screen.queryByRole('link', { name: 'Example subpage 1' })).not.toBeInTheDocument();
    expect(screen.getByText('Explore the website.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation links' }));
    expect(screen.getByRole('button', { name: /Services/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes dropdown when the user clicks outside', () => {
    render(<><Nav props={{ ...baseProps, variant: 'dropdown', dropdownOn: 'Services' }} compact /><button>Outside preview</button></>);
    fireEvent.click(screen.getByRole('button', { name: /Services/ }));
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside preview' }));
    expect(screen.getByRole('button', { name: /Services/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('supports dropdown and mega accordions on mobile', () => {
    const { rerender } = render(<Nav props={{ ...baseProps, variant: 'dropdown', dropdownOn: 'Services', subItems: 4 }} compact />);
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation links' }));
    const mobileDropdown = screen.getByRole('button', { name: /Services/ });
    fireEvent.click(mobileDropdown);
    expect(mobileDropdown).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Example subpage 1' })).toBeInTheDocument();
    rerender(<Nav props={{ items: 6, variant: 'mega', columns: 3, search: true }} compact />);
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation links' }));
    const megaToggle = screen.getByRole('button', { name: 'Example 1' });
    fireEvent.click(megaToggle);
    expect(megaToggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('searchbox', { name: 'Search example links' })).toBeInTheDocument();
  });

  it('toggles mobile links with an expanded-state announcement', () => {
    render(<Nav props={baseProps} compact />);
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    const menuButton = screen.getByRole('button', { name: 'Open navigation links' });
    fireEvent.click(menuButton);
    expect(screen.getByRole('button', { name: 'Close navigation links' })).toHaveAttribute('aria-expanded', 'true');
    expect(within(screen.getByRole('navigation', { name: 'Example mobile navigation' })).getAllByRole('link')).toHaveLength(5);
  });
});
