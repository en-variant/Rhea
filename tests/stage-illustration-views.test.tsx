// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import { ChecklistTopicSchema } from '@/lib/schemas';
import { TopicIllustration } from '@/components/stage/examples/TopicIllustration';

const topics = ChecklistTopicSchema.array().parse(website);
afterEach(cleanup);

describe('interactive illustration views', () => {
  it.each(['A', 'B'] as const)('shows a different content view for style %s and supports returning', async id => {
    const topic = topics.find(t => t.id === 'visual_style')!;
    const option = topic.options.find(o => o.id === id)!;
    render(<TopicIllustration topic={topic} option={option} />);
    const first = id === 'A' ? 'Room to breathe.' : 'MAKE A STATEMENT.';
    const second = id === 'A' ? 'Explore our work.' : 'IDEAS IN MOTION.';
    expect(screen.getByText(first)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View example content' }));
    expect(await screen.findByText(second)).toBeInTheDocument();
    expect(screen.queryByText(first)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to example home' }));
    expect(await screen.findByText(first)).toBeInTheDocument();
  });

  it('keeps edited CMS headline while switching between edit and preview', async () => {
    const topic = topics.find(t => t.id === 'cms_editing')!;
    render(<TopicIllustration topic={topic} option={topic.options[1]} />);
    fireEvent.change(screen.getByLabelText('Sample page headline'), { target: { value: 'My example site' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview edit' }));
    expect(screen.getByText('My example site')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Publish preview' }));
    expect(await screen.findByText('Page preview')).toBeInTheDocument();
    expect(screen.getByText('My example site')).toBeInTheDocument();
    expect(screen.queryByLabelText('Sample page headline')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Edit page' }));
    expect(await screen.findByLabelText('Sample page headline')).toHaveValue('My example site');
  });

  it.each(['A', 'B'] as const)('demonstrates phone width automatically in resize view %s', async id => {
    const topic = topics.find(t => t.id === 'mobile_responsive')!;
    render(<TopicIllustration topic={topic} option={topic.options.find(o => o.id === id)!} />);
    expect(within(screen.getByRole('group', { name: 'Example device' })).getByRole('button', { name: /^Desktop$/, pressed: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Resize' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Phone', pressed: true })).toBeInTheDocument());
    const phone = screen.getByRole('group', { name: 'Phone example viewport' });
    expect(phone).toHaveStyle({ aspectRatio: '9 / 19' });
    expect(phone).toHaveStyle({ maxWidth: '156px' });
    expect(within(phone).getByLabelText('Scrollable example website').firstElementChild).toHaveStyle({ width: id === 'A' ? '100%' : '440px' });
    expect(phone.querySelector('[data-service-columns]')).toHaveAttribute('data-service-columns', id === 'A' ? '1' : '3');
    fireEvent.click(screen.getByRole('button', { name: 'Tablet' }));
    expect(screen.getByRole('button', { name: 'Tablet', pressed: true })).toBeInTheDocument();
    const tablet = screen.getByRole('group', { name: 'Tablet example viewport' });
    expect(tablet).toHaveStyle({ aspectRatio: '3 / 4' });
    expect(tablet).toHaveStyle({ maxWidth: '240px' });
    expect(within(tablet).getByLabelText('Scrollable example website').firstElementChild).toHaveStyle({ width: id === 'A' ? '100%' : '440px' });
    expect(tablet.querySelector('[data-service-columns]')).toHaveAttribute('data-service-columns', id === 'A' ? '2' : '3');
    expect(tablet.querySelector('[data-layout]')).toHaveAttribute('data-layout', id === 'A' ? 'tablet' : 'desktop');
    fireEvent.click(screen.getByRole('button', { name: 'Phone' }));
    expect(screen.getByRole('group', { name: 'Phone example viewport' }).querySelector('[data-layout]')).toHaveAttribute('data-layout', id === 'A' ? 'phone' : 'desktop');
    fireEvent.click(within(screen.getByRole('group', { name: 'Example device' })).getByRole('button', { name: /^Desktop$/ }));
    expect(screen.getByRole('group', { name: 'Desktop example viewport' })).toHaveStyle({ width: '100%' });
  });
});
