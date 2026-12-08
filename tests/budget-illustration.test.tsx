// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import branding from '@/data/branding.json';
import type { ChecklistTopic } from '@/lib/schemas';
import { illustrationFrames } from '@/lib/preview/illustrations';
import { TopicIllustration } from '@/components/stage/examples/TopicIllustration';
import { isWebsiteBudgetOption } from '@/components/stage/examples/BudgetIllustration';

const topic = (website as ChecklistTopic[]).find(item => item.id === 'budget')!;
afterEach(cleanup);

describe('website budget preview', () => {
  for (const [index, label] of [[0, 'Starter design example'], [1, 'Custom design example']] as const) {
    it(`shows the ${label} and navigates locally between the same two example pages`, async () => {
      render(<TopicIllustration topic={topic} option={topic.options[index]} />);
      expect(screen.getByText(new RegExp(label))).toBeInTheDocument();
      const nav = screen.getByRole('group', { name: 'Example website pages' });
      const home = screen.getByRole('region', { name: 'Example home page' });
      if (index === 1) expect(within(home).getByText('Make yourself at home')).toBeInTheDocument();
      else expect(within(home).queryByText('Make yourself at home')).not.toBeInTheDocument();
      expect(within(home).getByRole('img', { name: 'Example café interior' })).toBeInTheDocument();
      expect(within(nav).getByRole('button', { name: 'Home' })).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(within(home).getByRole('button', { name: /Explore the menu/ }));
      const menu = screen.getByRole('region', { name: 'Example menu page' });
      expect(within(menu).getByText('Espresso', { exact: true })).toBeInTheDocument();
      expect(within(menu).getByText('Cappuccino')).toBeInTheDocument();
      expect(within(menu).getByText('Butter croissant')).toBeInTheDocument();
      expect(within(nav).getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(within(nav).getByRole('button', { name: 'Home' }));
      expect(screen.getByRole('region', { name: 'Example home page' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Work' }));
      const workHeading = illustrationFrames(topic, topic.options[index])[1].heading;
      expect(await screen.findByRole('heading', { name: workHeading })).toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Example home page' })).not.toBeInTheDocument();
      expect(screen.getByText('Illustrative design only; colours, page count and price are not agreed.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Scope' }));
      expect(await screen.findByRole('region', { name: 'Example home page' })).toBeInTheDocument();
    });
  }

  it('does not override the branding budget or other catalog questions', () => {
    expect(topic.options.every(option => isWebsiteBudgetOption(topic, option))).toBe(true);
    for (const item of [...website, ...branding] as ChecklistTopic[]) {
      if (item === topic) continue;
      expect(item.options.some(option => isWebsiteBudgetOption(item, option))).toBe(false);
    }
  });
});
