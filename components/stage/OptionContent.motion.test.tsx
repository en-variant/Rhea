// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import website from '@/data/website.json';
import branding from '@/data/branding.json';
import { OptionContent } from './OptionContent';
import { ChecklistTopicSchema, type ChecklistTopic } from '@/lib/schemas';

const topics = [
  ...ChecklistTopicSchema.array().parse(website),
  ...(branding as ChecklistTopic[]),
];

afterEach(() => cleanup());

describe('stage interaction hint', () => {
  it('stops prompting after the first interaction', () => {
    const topic = topics.find((item) => item.kind === 'process')!;
    render(<OptionContent topic={topic} options={[topic.options[0]]} seenZoom={false} onZoomComplete={() => undefined} />);

    const hint = screen.getByText('Try clicking');
    expect(hint).toBeInTheDocument();
    fireEvent.pointerDown(hint);
    expect(screen.queryByText('Try clicking')).not.toBeInTheDocument();
  });
});
