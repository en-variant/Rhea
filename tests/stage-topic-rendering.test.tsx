// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import branding from '@/data/branding.json';
import { MiniPage } from '@/components/stage/MiniPage';
import { OptionContent } from '@/components/stage/OptionContent';
import { ProcessStrip } from '@/components/stage/examples/ProcessStrip';
import { TradeoffBars } from '@/components/stage/examples/TradeoffBars';
import { ChecklistTopicSchema, type ChecklistTopic } from '@/lib/schemas';

const topics = [
  ...ChecklistTopicSchema.array().parse(website),
  ...(branding as ChecklistTopic[]),
];

afterEach(() => cleanup());

describe('stage rendering data', () => {
  it.each(topics.map((topic) => [topic.topic, topic] as const))('renders every option for %s', (_label, topic) => {
    const { container } = render(
      <OptionContent topic={topic} options={topic.options} seenZoom={false} onZoomComplete={() => undefined} />,
    );
    for (const option of topic.options) expect(container).toHaveTextContent(option.title);
    expect(container.textContent).not.toMatch(/Example only|Example for Option/i);
  });

  it('renders all five regions in the full generic page', () => {
    render(<MiniPage targetRegion="content" registerRegion={() => undefined} />);
    for (const region of ['header', 'hero', 'content', 'form', 'footer']) {
      expect(document.querySelector(`[data-region="${region}"]`)).toBeInTheDocument();
    }
  });

  it('provides process ownership, additions, and explanations', () => {
    const topic = topics.find((item) => item.kind === 'process')!;
    render(<ProcessStrip topic={topic} options={[topic.options[0]]} />);
    expect(screen.getAllByText(/Adds time|Included/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Client|Freelancer|Both/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('tooltip').length).toBe(6);
  });

  it('shows labeled tradeoff levels and checklist meanings without money', () => {
    const topic = topics.find((item) => item.kind === 'tradeoff')!;
    render(<TradeoffBars options={[topic.options[0]]} />);
    expect(screen.getByText('What this usually means')).toBeInTheDocument();
    expect(screen.getAllByText(/Low|Medium|High/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/[$€£₹]\s?\d/);
  });

  it('uses the camera for a visual option and keeps the intro controls available', () => {
    const topic = topics.find((item) => item.id === 'pages')!;
    const { container } = render(
      <OptionContent topic={topic} options={[topic.options[0]]} seenZoom={false} onZoomComplete={() => undefined} />,
    );
    expect(container.querySelector('[data-camera-phase="overview"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Skip intro' })).toBeInTheDocument();
    expect(screen.getByText('Typical layout, for orientation. This is not your site.')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-region]')).toHaveLength(5);
  });
});
