import { describe, expect, it } from 'vitest';
import website from '@/data/website.json';
import branding from '@/data/branding.json';
import { illustrationFrames } from '@/lib/preview/illustrations';
import type { ChecklistTopic } from '@/lib/schemas';

describe('catalog visual illustrations', () => {
  const topics = [...website, ...branding] as ChecklistTopic[];
  const cases = topics.flatMap(topic => topic.options.map(option => ({topic,option})));
  it.each(cases.filter(({topic})=>topic.kind!=='visual').map(({topic,option})=>[topic.id,option.title,topic,option] as const))('covers %s — %s', (_id,_title,topic,option) => {
    const frames = illustrationFrames(topic,option);
    expect(frames.length).toBeGreaterThanOrEqual(2);
    expect(new Set(frames.map(frame=>frame.label)).size).toBe(frames.length);
    for (const frame of frames) {
      expect(frame.heading).not.toBe('');
      expect(frame.items.length).toBeGreaterThan(0);
    }
  });
  it('distinguishes shared topic ids by actual catalog option wording', () => {
    const web = topics.find(topic=>topic.id==='deadline')!;
    const brand = topics.filter(topic=>topic.id==='deadline')[1];
    expect(illustrationFrames(web,web.options[0])).not.toEqual(illustrationFrames(brand,brand.options[0]));
  });
  it('does not attach examples to unknown options', () => {
    expect(illustrationFrames({id:'pages'},{title:'Unknown option'})).toEqual([]);
  });
});
