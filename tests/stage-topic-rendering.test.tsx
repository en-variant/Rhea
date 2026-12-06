// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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

  it.each(topics.filter((topic) => topic.kind === 'tradeoff').map((topic) => [topic.topic, topic] as const))(
    'shows exact independent time, work and cost wording for %s', (_label, topic) => {
      render(<TradeoffBars options={topic.options} />);
      for (const option of topic.options) {
        const card = within(screen.getByRole('article', { name: `Option ${option.id}: ${option.title}` }));
        expect(card.getByRole('img', { name: /^Overall effort:/ })).toBeInTheDocument();
        expect(card.getAllByRole('img')).toHaveLength(1);
        for (const [label, value] of [['Time', option.time], ['Work', option.work], ['Cost', option.cost]]) {
          expect(card.getByText(label, { selector: 'dt' }).parentElement).toHaveTextContent(value);
        }
      }
    },
  );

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

  it('unlocks the full live form surface after the camera introduction', async () => {
    const topic = topics.find((item) => item.id === 'contact_form')!;
    const { container } = render(
      <OptionContent topic={topic} options={[topic.options[1]]} seenZoom={false} onZoomComplete={() => undefined} />,
    );
    const live = container.querySelector<HTMLElement>('[aria-label="Live option example"]')!;
    expect(live).toHaveAttribute('inert');
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }));
    expect(live).not.toHaveAttribute('inert');
    expect(live).toHaveClass('inset-0', 'overflow-y-auto');
    // The preview registry loads this component with next/dynamic.
    expect(await within(live).findByLabelText(/^Budget range/, {}, { timeout: 3000 })).toBeInTheDocument();
    fireEvent.click(within(live).getByRole('button', { name: 'Send' }));
    expect(within(live).getByText('Name is required.')).toBeInTheDocument();
  });

});
