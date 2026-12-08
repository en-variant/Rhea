// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import type { ChecklistTopic } from '@/lib/schemas';
import { TopicIllustration } from '@/components/stage/examples/TopicIllustration';

const topic = (website as ChecklistTopic[]).find(topic => topic.id === 'media_provider')!;
const supplied = ['Café Central logo', 'Café Central exterior in Vienna', 'Café Central historic café interior'];
const stock = ['Stock photograph of a café terrace', 'Stock photograph of a modern coffee shop interior', 'Stock photograph of a croissant and hot drink'];
afterEach(cleanup);

describe('media-provider photo previews', () => {
  it('shows three real example assets and retains them in the supplied-assets layout', async () => {
    render(<TopicIllustration topic={topic} option={topic.options[0]} />);
    for (const label of supplied) {
      expect(screen.getByRole('img', { name: label })).toHaveAttribute('src', expect.stringContaining('/media/asset-preview/'));
    }
    expect(screen.queryByRole('img', { name: stock[0] })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Place assets' }));
    expect(await screen.findByText('Welcome to the café')).toBeInTheDocument();
    for (const label of supplied) expect(screen.getByRole('img', { name: label })).toBeInTheDocument();
  });

  it('shows three distinct stock photos and a text logo in the stock layout', async () => {
    render(<TopicIllustration topic={topic} option={topic.options[1]} />);
    for (const label of stock) {
      expect(screen.getByRole('img', { name: label })).toHaveAttribute('src', expect.stringContaining('/media/asset-preview/'));
    }
    expect(screen.queryByRole('img', { name: supplied[0] })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Place assets' }));
    expect(await screen.findByText('Example Café')).toBeInTheDocument();
    for (const label of stock) expect(screen.getByRole('img', { name: label })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: supplied[0] })).not.toBeInTheDocument();
  });
});
