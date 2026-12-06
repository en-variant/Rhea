// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import branding from '@/data/branding.json';
import type { ChecklistTopic } from '@/lib/schemas';
import { TopicIllustration } from '@/components/stage/examples/TopicIllustration';

const topics = [...website, ...branding] as ChecklistTopic[];
afterEach(cleanup);

function show(id: string, index: number) {
  const topic = topics.find(topic => topic.id === id)!;
  render(<TopicIllustration topic={topic} option={topic.options[index]} />);
}

describe('topic-specific local preview controls', () => {
  it('edits sample CMS text locally', () => {
    show('cms_editing', 1);
    fireEvent.change(screen.getByLabelText('Sample page headline'), { target: { value: 'Sample changed headline' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview edit' }));
    expect(screen.getByText('Sample changed headline')).toBeInTheDocument();
    expect(screen.getByText(/Nothing is published/)).toBeInTheDocument();
  });
  it('demonstrates a language switcher only for the multilingual option', () => {
    show('languages', 1);
    fireEvent.click(screen.getByRole('button', { name: 'Kannada' }));
    expect(screen.getByText('ನಮಸ್ಕಾರ')).toBeInTheDocument();
    cleanup();
    show('languages', 0);
    expect(screen.queryByRole('button', { name: 'Kannada' })).not.toBeInTheDocument();
  });
  it('lets the visitor select an example device', () => {
    show('mobile_responsive', 0);
    fireEvent.click(screen.getByRole('button', { name: 'Phone' }));
    expect(screen.getByRole('button', { name: 'Phone' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('simulates an integration without making a real request', () => {
    show('integrations', 1);
    fireEvent.click(screen.getByRole('button', { name: '10:00' }));
    expect(screen.getByRole('status')).toHaveTextContent('No external service contacted.');
  });
  it('exposes the tagline only when the option includes one', () => {
    show('name_tagline', 0);
    expect(screen.queryByText('Example tagline')).not.toBeInTheDocument();
    cleanup();
    show('name_tagline', 1);
    expect(screen.getByText('Example tagline')).toBeInTheDocument();
  });
});
