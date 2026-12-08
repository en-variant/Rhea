import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import website from '@/data/website.json';
import branding from '@/data/branding.json';
import type { ChecklistTopic } from '@/lib/schemas';
import { TopicIllustration } from '@/components/stage/examples/TopicIllustration';
import { Nav } from '@/components/stage/examples/Nav';
import { Form } from '@/components/stage/examples/Form';
import { PageTabs } from '@/components/stage/examples/PageTabs';
import { Hero } from '@/components/stage/examples/Hero';
import { Blog } from '@/components/stage/examples/Blog';
import { Shop } from '@/components/stage/examples/Shop';
import { illustrationFrames } from '@/lib/preview/illustrations';

const topics = [...website, ...branding] as ChecklistTopic[];
const nonvisual = topics.filter(topic => topic.kind !== 'visual').flatMap(topic => topic.options.map(option => ({topic,option})));

describe('neutral option illustration rendering', () => {
  it.each(nonvisual.map(({topic,option}) => [topic.id,option.title,topic,option] as const))('renders %s — %s', (_id,_title,topic,option) => {
    const markup = renderToStaticMarkup(<TopicIllustration topic={topic} option={option} />);
    const frames = illustrationFrames(topic,option);
    expect(markup).toContain(frames[0].heading);
    const isWebsiteBudget = topic.id === 'budget' && [
      'Lean starter build focused on essentials only',
      'Full custom build with tailored design and polish',
    ].includes(option.title);

    expect(markup).toContain(
      isWebsiteBudget
        ? 'Illustrative design only; colours, page count and price are not agreed.'
        : 'Neutral example, not a final design.'
    );
    expect(markup).toContain('Next view');
  });
});

const examples = { nav: Nav, form: Form, pageTabs: PageTabs, hero: Hero, blog: Blog, shop: Shop };
const visual = topics.flatMap(topic => topic.options.filter(option => option.preview).map(option => ({topic, option})));
describe('existing visual options', () => {
  it.each(visual.map(({topic,option})=>[topic.id,option.title,option] as const))('renders %s — %s', (_id,_title,option) => {
    const preview = option.preview!;
    const Example = examples[preview.component];
    const markup = renderToStaticMarkup(<Example props={preview.props} compact optionId={option.id} />);
    expect(markup).toContain('Example');
    expect(markup).toContain('Look and style are decided separately.');
    expect(markup).not.toMatch(/#1F4D3A|#14352A|#EEF4EF/);
  });
});
