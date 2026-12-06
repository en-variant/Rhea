// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import axe from 'axe-core';
import { Form } from '@/components/stage/examples/Form';
import { PageTabs } from '@/components/stage/examples/PageTabs';
import { Blog } from '@/components/stage/examples/Blog';
import { Shop } from '@/components/stage/examples/Shop';
import { Hero } from '@/components/stage/examples/Hero';
import website from '@/data/website.json';
import { registeredPreviewComponents } from '@/components/stage/registry';
import { WebsiteChecklistSchema } from '@/lib/schemas';

const checkedWebsite = WebsiteChecklistSchema.parse(website);

afterEach(() => cleanup());

describe('option example previews', () => {
  it('validates required fields and confirms that nothing was sent', () => {
    render(<Form key="Form" compact props={{ variant: 'basic', fields: ['name', 'email', 'message'] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Example' } });
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'example@example.test' } });
    fireEvent.change(screen.getByLabelText(/^Message/), { target: { value: 'Example message' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Demo only. Nothing was sent.')).toBeInTheDocument();
  });

  it('renders only the fields supplied in its props', () => {
    render(<Form key="Form" compact props={{ variant: 'detailed', fields: ['name', 'service', 'message'], validation: true }} />);
    expect(screen.getByLabelText(/^Service/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Phone/)).not.toBeInTheDocument();
  });

  it('changes the selected page tab and shows a page example', () => {
    render(<PageTabs key="PageTabs" compact props={{ count: 5, variant: 'standard' }} />);
    const tab = screen.getByRole('tab', { name: 'Page 3' });
    fireEvent.click(tab);
    expect(tab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Example page 3')).toBeInTheDocument();
    expect(screen.queryByLabelText('Example page tree')).not.toBeInTheDocument();
  });

  it('opens a skeleton post and filters category examples', () => {
    render(<Blog key="Blog" compact props={{ variant: 'list', posts: 3 }} />);
    fireEvent.click(screen.getByRole('button', { name: /Example post 1/ }));
    expect(screen.getByRole('article', { name: 'Example post 1' })).toBeInTheDocument();
    cleanup();
    render(<Blog key="Blog" compact props={{ variant: 'categories', posts: 3, categories: 3, search: true }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Example category 2' }));
    expect(screen.getByRole('button', { name: /Example post 2/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Example post 1/ })).not.toBeInTheDocument();
  });

  it('shows no shop, a quote demo, and a working cart flow from props', () => {
    const { rerender } = render(<Shop key="Shop" compact props={{ variant: 'none', products: 0 }} />);
    expect(screen.getByText('No shop')).toBeInTheDocument();
    rerender(<Shop key="Shop" compact props={{ variant: 'catalogue', products: 1, payments: false }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Request quote' }));
    expect(screen.getByText('Demo only. A freelancer can discuss a request.')).toBeInTheDocument();
    rerender(<Shop key="Shop" compact props={{ variant: 'checkout', products: 1, payments: true }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cart (1)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Checkout' }));
    expect(screen.getByText('Demo only. No order was placed.')).toBeInTheDocument();
  });

  it('activates the hero example button without leaving the example', () => {
    render(<Hero key="Hero" compact props={{ variant: 'image', image: true }} />);
    expect(screen.getByRole('img', { name: 'Image placeholder' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Example button' }));
    expect(screen.getByText('Example action only.')).toBeInTheDocument();
  });

  it.each([
    ['Form', <Form key="Form" compact props={{ variant: 'basic', fields: ['name', 'email', 'message'] }} />],
    ['PageTabs', <PageTabs key="PageTabs" compact props={{ count: 5, variant: 'standard' }} />],
    ['Blog', <Blog key="Blog" compact props={{ variant: 'list', posts: 3 }} />],
    ['Shop', <Shop key="Shop" compact props={{ variant: 'catalogue', products: 4, payments: false }} />],
    ['Hero', <Hero key="Hero" compact props={{ variant: 'image', image: true }} />],
  ])('has no axe violations in %s', async (_name, component) => {
    const { container } = render(component);
    expect((await axe.run(container)).violations).toEqual([]);
  });

  it('registers every preview component referenced by website data', () => {
    const names = new Set(registeredPreviewComponents);
    for (const topic of checkedWebsite) {
      for (const option of topic.options) {
        if (option.preview) expect(names.has(option.preview.component as never)).toBe(true);
      }
    }
  });
});
