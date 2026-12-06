// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import { OptionExample } from '@/components/stage/OptionStage';
import { describeOption } from '@/lib/preview/describe';
import { WebsiteChecklistSchema } from '@/lib/schemas';

const topics = WebsiteChecklistSchema.parse(website);
const previewOptions = topics.flatMap((topic) => topic.options.filter((option) => option.preview));

afterEach(() => cleanup());

describe('rendered examples match checklist props', () => {
  it.each(previewOptions.map((option) => [option.id, option] as const))('keeps option %s summary and live example in sync', async (_id, option) => {
    const preview = option.preview;
    if (!preview) throw new Error('Expected a preview from the fixture');
    const summary = describeOption(preview);
    const { container } = render(<OptionExample option={option} />);
    expect(await screen.findByText(summary)).toBeInTheDocument();
    const example = container.querySelector('[aria-label^="Example for Option"]');
    expect(example).not.toBeNull();

    switch (preview.component) {
      case 'nav':
        await screen.findByRole('navigation', { name: `Option ${option.id} example navigation` });
        expect(example?.querySelectorAll('[data-nav-item="true"]')).toHaveLength(preview.props.items as number);
        expect(summary.toLowerCase()).toContain(String(preview.props.variant));
        break;
      case 'form': {
        const form = await within(example as HTMLElement).findByRole('form');
        expect(form.querySelectorAll('input, textarea, select')).toHaveLength((preview.props.fields as string[]).length);
        for (const field of preview.props.fields as string[]) {
          const label = field === 'budgetRange' ? 'Budget range' : `${field[0].toUpperCase()}${field.slice(1)}`;
          expect(within(form).getByLabelText(new RegExp(`^${label}`))).toBeInTheDocument();
        }
        expect(summary).toContain(String(preview.props.variant));
        break;
      }
      case 'pageTabs':
        await within(example as HTMLElement).findByRole('tablist');
        expect(within(example as HTMLElement).getAllByRole('tab')).toHaveLength(preview.props.count as number);
        if (preview.props.variant === 'subpages') expect(within(example as HTMLElement).getByLabelText('Example page tree')).toBeInTheDocument();
        expect(summary).toContain(String(preview.props.count));
        break;
      case 'blog':
        if (preview.props.variant === 'none') {
          expect(await within(example as HTMLElement).findByText('No blog')).toBeInTheDocument();
        } else {
          await within(example as HTMLElement).findAllByRole('button', { name: /Example post/ });
          expect(within(example as HTMLElement).getAllByRole('button', { name: /Example post/ })).toHaveLength(preview.props.posts as number);
          if (preview.props.variant === 'categories') expect(within(example as HTMLElement).getByRole('searchbox')).toBeInTheDocument();
        }
        expect(summary.toLowerCase()).toContain(String(preview.props.variant));
        break;
      case 'shop':
        if (preview.props.variant === 'none') {
          expect(await within(example as HTMLElement).findByText('No shop')).toBeInTheDocument();
        } else {
          const action = preview.props.variant === 'checkout' ? 'Add to cart' : 'Request quote';
          await within(example as HTMLElement).findAllByRole('button', { name: action });
          expect(within(example as HTMLElement).getAllByRole('button', { name: action })).toHaveLength(preview.props.products as number);
        }
        expect(summary.toLowerCase()).toContain(String(preview.props.variant));
        break;
      case 'hero':
        if (preview.props.variant === 'image') expect(await within(example as HTMLElement).findByRole('img', { name: 'Image placeholder' })).toBeInTheDocument();
        else expect(within(example as HTMLElement).queryByRole('img', { name: 'Image placeholder' })).not.toBeInTheDocument();
        expect(summary.toLowerCase()).toContain(String(preview.props.variant));
        break;
    }
  });
});
