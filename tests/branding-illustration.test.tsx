import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import branding from '@/data/branding.json';
import website from '@/data/website.json';
import { type ChecklistTopic } from '@/lib/schemas';
import { illustrationFrames } from '@/lib/preview/illustrations';
import { brandingGraphic } from '@/components/stage/examples/BrandingIllustration';
import { TopicIllustration } from '@/components/stage/examples/TopicIllustration';

const topics = branding as ChecklistTopic[];

function frameMarkup(id: string, optionIndex: number, view: number) {
  const topic = topics.find(t => t.id === id)!;
  const option = topic.options[optionIndex];
  const frame = illustrationFrames(topic, option)[view];
  return renderToStaticMarkup(<>{brandingGraphic(topic, option, frame)}</>);
}

describe('branding preview fidelity', () => {
  it('distinguishes all five logo lockups and keeps the basic set to two', () => {
    const a = frameMarkup('logo_variations', 0, 0);
    const b = frameMarkup('logo_variations', 1, 0);
    for (const variant of ['primary', 'stacked', 'horizontal', 'icon', 'monochrome']) {
      expect(b).toContain(`data-logo-variant="${variant}"`);
    }
    expect(a.match(/data-logo-variant=/g)).toHaveLength(2);
    expect(a).not.toContain('data-logo-variant="monochrome"');
  });

  it('renders requested file types without adding source files to the core pack', () => {
    const a = frameMarkup('file_formats', 0, 0);
    const b = frameMarkup('file_formats', 1, 0);
    for (const format of ['SVG','PNG','PDF']) {
      expect(a).toContain(`data-file-format="${format}"`);
      expect(b).toContain(`data-file-format="${format}"`);
    }
    for (const format of ['AI','EPS','Brand sheet']) {
      expect(a).not.toContain(`data-file-format="${format}"`);
      expect(b).toContain(`data-file-format="${format}"`);
    }
    expect(a).toContain('repeating-conic-gradient');
    expect(frameMarkup('file_formats', 0, 1)).toContain('same vector stays sharp');
    expect(frameMarkup('file_formats', 0, 1)).toContain('Transparent background');
  });

  it('keeps small PDF and brand sheet wordmarks on one line in neutral artwork', () => {
    const basic = frameMarkup('file_formats', 0, 0);
    const expanded = frameMarkup('file_formats', 1, 0);
    for (const [markup, formats] of [[basic, ['PDF']], [expanded, ['PDF', 'Brand sheet']]] as const) {
      for (const format of formats) {
        const doc = markup.split(`data-document-thumbnail="${format}"`)[1];
        expect(doc).toBeDefined();
        const thumbnail = doc.split('</p>')[0];
        expect(thumbnail).toContain('text-neutral-900');
        expect(thumbnail).toContain('whitespace-nowrap');
        expect(thumbnail).toContain('EXAMPLE.');
        expect(thumbnail).not.toContain('data-logo-variant');
      }
      expect(markup).toContain('bg-white p-3 text-neutral-900');
    }
  });

  it('shows palette roles without inventing actual client colours', () => {
    expect(frameMarkup('colour_palette', 0, 1)).toContain('Client values: to be supplied');
    expect(frameMarkup('colour_palette', 0, 1)).toContain('Hex codes: to be refined');
    expect(frameMarkup('colour_palette', 1, 1)).toContain('Hex to be agreed');
    for (const i of [0,1]) {
      for (const view of [0,1]) {
        const markup = frameMarkup('colour_palette', i, view);
        expect(markup).toContain('data-palette-application');
        expect(markup).toContain('Actual colours and hex codes remain a client decision');
      }
    }
  });

  it('shows distinct detailed marks and retains the badge in both placement examples', () => {
    const concept = frameMarkup('style_direction', 1, 0);
    expect(concept).toContain('data-mark="badge"');
    expect(concept).toContain('data-mark="emblem"');
    const placement = frameMarkup('style_direction', 1, 1);
    expect(placement.match(/data-mark="badge"/g)).toHaveLength(2);
    expect(placement).not.toContain('data-mark="geometric"');
  });

  it('retains the tagline in placements only when selected', () => {
    expect(frameMarkup('name_tagline', 0, 1)).not.toContain('Example tagline');
    expect(frameMarkup('name_tagline', 1, 1).match(/Example tagline/g)).toHaveLength(2);
  });

  it.each([0,1])('limits branding deadline %s to first concept review in both views', i => {
    const topic = topics.find(t=>t.id==='deadline')!;
    const frames = illustrationFrames(topic, topic.options[i]);
    expect(frames[0].items.at(-1)).toBe('First concepts ready for review');
    expect(frames[0].items).not.toContain('Delivery');
    expect(frameMarkup('deadline',i,0)).toContain('First concepts ready for review');
    expect(frameMarkup('deadline',i,1)).toContain('not final files or project completion');
    expect(frameMarkup('deadline',i,0)).toContain(i===0?'5–7 days':'2–3 weeks');
  });

  it('keeps the website deadline and revision previews on their original rendering path', () => {
    for (const id of ['deadline','revisions','budget']) {
      const topic = (website as ChecklistTopic[]).find(t=>t.id===id)!;
      for (const option of topic.options) {
        for (const frame of illustrationFrames(topic, option)) {
          expect(brandingGraphic(topic,option,frame)).toBeNull();
        }
      }
    }
  });

  it('keeps the mini brand identity scope to the requested logo and guidance', () => {
    const topic = topics.find(t=>t.id==='budget')!;
    expect(illustrationFrames(topic,topic.options[1])[1].items).toEqual(['Logo','Colour and font guidance','Mini guide']);
  });

  it('illustrates print objects only in the digital-and-print option', () => {
    const a = frameMarkup('usage_medium',0,0);
    const b = frameMarkup('usage_medium',1,0);
    for (const kind of ['Packaging','Signage','Business card']) {
      expect(a).not.toContain(`data-placement="${kind}"`);
      expect(b).toContain(`data-placement="${kind}"`);
    }
    expect(a).toContain('data-placement="Slide cover"');
  });

  it('illustrates preserving the same circular triangle in a vector refresh', () => {
    const markup = frameMarkup('existing_assets',1,0);
    expect(markup).toContain('Existing circular triangle sketch');
    expect(markup).toContain('Refined circular triangle vector');
    expect(markup).not.toContain('data-mark="geometric"');
    expect(markup).toContain('same underlying mark');
  });

  it('distinguishes two chosen-concept rounds from up to four across concepts', () => {
    const a = frameMarkup('revisions',0,0);
    const b = frameMarkup('revisions',1,0);
    expect(a.match(/data-revision-round=/g)).toHaveLength(3);
    expect(b.match(/data-revision-round=/g)).toHaveLength(5);
    expect(a).not.toContain('data-mark="emblem"');
    expect(b).toContain('data-mark="emblem"');
    expect(b).toContain('not four mandatory rounds');
    expect(frameMarkup('revisions',0,1)).toContain('within the chosen concept');
    expect(frameMarkup('revisions',1,1)).toContain('different concepts as agreed');
  });

  it('integrates the new renderer into the existing option illustration', () => {
    const topic = topics.find(t=>t.id==='existing_assets')!;
    const markup = renderToStaticMarkup(<TopicIllustration topic={topic} option={topic.options[1]}/>);
    expect(markup).toContain('Refined circular triangle vector');
    expect(markup).toContain('Next view');
    expect(markup).toContain('Neutral example, not a final design.');
  });
});
