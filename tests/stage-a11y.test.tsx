// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import type { ChecklistTopic } from '@/lib/schemas';
import { useRheaStore, type OptionStageState } from '@/lib/store';
import { OptionStage } from '@/components/stage/OptionStage';

const topic: ChecklistTopic = {
  id: 'menu', topic: 'Navigation menu', whatIsThis: 'This is the set of links that helps people move around.', region: 'header', kind: 'visual', priority: 1,
  patterns: [], negations: [], question: 'Which menu?', whyItMatters: 'It helps visitors move around.',
  options: [
    { id: 'A', title: 'Simple', time: 'Draft estimate', work: 'Example only', cost: 'Not priced', effort: 1, typicalHours: [1, 3], hoursVerified: false, preview: { component: 'nav', props: { variant: 'simple', items: 5, dropdown: false } } },
    { id: 'B', title: 'Dropdown', time: 'Draft estimate', work: 'Example only', cost: 'Not priced', effort: 2, typicalHours: [3, 6], hoursVerified: false, preview: { component: 'nav', props: { variant: 'dropdown', items: 5, dropdownOn: 'Services', subItems: 4 } } },
  ],
  recommended: 'A', verified: true,
};

const stageFor = (mode: OptionStageState['mode'], hoverOptionId: OptionStageState['hoverOptionId'], pinned: OptionStageState['pinned']): OptionStageState => ({
  activeTopicId: 'menu', mode, hoverOptionId, pinned, seenZoom: true,
});

afterEach(() => {
  cleanup();
  useRheaStore.setState({ stage: { activeTopicId: null, mode: 'idle', hoverOptionId: null, pinned: [null, null], seenZoom: false } });
});

describe('OptionStage accessibility by mode', () => {
  it.each([
    ['zooming', stageFor('zooming', null, [null, null])],
    ['explaining', stageFor('explaining', null, [null, null])],
    ['previewing', stageFor('previewing', 'A', [null, null])],
    ['pinned', stageFor('explaining', null, ['A', null])],
    ['comparing', stageFor('comparing', null, ['A', 'B'])],
  ] as const)('has no axe violations while %s', async (_name, stage) => {
    useRheaStore.setState({ stage });
    const { container } = render(<OptionStage topic={topic} />);
    expect(screen.getByRole('region', { name: 'Option stage' })).toBeInTheDocument();
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
