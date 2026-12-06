import { describe, expect, it } from 'vitest';
import website from '@/data/website.json';
import { describeOption } from '@/lib/preview/describe';
import { WebsiteChecklistSchema } from '@/lib/schemas';

const topics = WebsiteChecklistSchema.parse(website);

describe('website option preview data', () => {
  it('validates every topic, option and draft hour range', () => {
    for (const topic of topics) {
      expect(topic.whatIsThis.trim()).not.toBe('');
      for (const option of topic.options) {
        if (!option.typicalHours) throw new Error(`Missing hour range for ${topic.id}/${option.id}`);
        expect(option.typicalHours[0]).toBeGreaterThan(0);
        expect(option.typicalHours[0]).toBeLessThanOrEqual(option.typicalHours[1]);
        expect(option.hoursVerified).toBe(false);
      }
    }
  });

  it('builds summaries from preview props for every option with a preview', () => {
    for (const topic of topics) {
      for (const option of topic.options) {
        if (!option.preview) continue;
        const summary = describeOption(option.preview);
        const { component, props } = option.preview;
        if (component === 'nav') {
          expect(summary).toContain(String(props.items));
          expect(summary.toLowerCase()).toContain(String(props.variant));
        } else if (component === 'form') {
          expect(summary).toContain(String((props.fields as string[]).length));
          expect(summary).toContain(String(props.variant));
        } else if (component === 'pageTabs') {
          expect(summary).toContain(String(props.count));
          expect(summary).toContain(String(props.variant));
        } else if (component === 'blog' || component === 'shop') {
          expect(summary.toLowerCase()).toContain(String(props.variant));
          if (typeof props.posts === 'number') expect(summary).toContain(String(props.posts));
          if (typeof props.products === 'number' && props.products > 0) expect(summary).toContain(String(props.products));
        } else {
          expect(summary.toLowerCase()).toContain(String(props.variant));
        }
      }
    }
  });
});
