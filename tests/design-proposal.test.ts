import { describe, expect, it } from 'vitest';
import { designContext, enhancementBreakdown, enhancementHours, preset, proposalSchema, resolveProposal, type DesignContext } from '@/lib/design-proposal';
import type { inspectBrief } from '@/lib/freelancer';

const context: DesignContext = { sections: ['hero', 'contact'], hero: 'center', nav: 'classic', noMotion: true, pages: ['Home', 'Contact'], evidence: [] };

describe('visual design proposals', () => {
  it.each([0, 1, 2] as const)('starts tier %i with zero incremental effort', level => {
    const proposal = preset(level, context);
    expect(enhancementHours(proposal, level, context)).toEqual([0, 0]);
    expect(proposal.visual.sections).toEqual(['hero', 'contact']);
    expect(proposal.visual.effect).toBe('none');
  });
  it('prices specific enhancements and releases their allowance on removal', () => {
    const original = preset(0, context);
    const proposal = { ...original, layout: 'editorial' as const, visual: { ...original.visual, sections: [...original.visual.sections, 'gallery' as const], gallery: 'mosaic' as const } };
    expect(enhancementBreakdown(proposal, 0, context).map(row => row.key)).toEqual(['section-gallery', 'layout', 'gallery']);
    expect(enhancementHours(proposal, 0, context)).toEqual([4, 8]);
    expect(enhancementHours({ ...proposal, visual: { ...proposal.visual, sections: original.visual.sections } }, 0, context)).toEqual([1.5, 3]);
    expect(original.visual.sections).toEqual(['hero','contact']);
  });
  it('does not add a second charge for a confirmed section or negative credit for simpler variants', () => {
    const original = preset(2, context);
    expect(enhancementHours({ ...original, layout: 'center', visual: { ...original.visual, sections: ['hero'], nav: 'classic', effect: 'none', depth: 'none' } }, 2, context)).toEqual([0,0]);
  });
  it('migrates existing Phase 4 saved proposals and keeps their content', () => {
    const old = { title: 'My brand', headline: 'My headline', palette: 'ocean', layout: 'split', serif: true, rounded: true, motion: true };
    const parsed = proposalSchema.parse(old);
    const proposal = resolveProposal(parsed, 1, context);
    expect(proposal.title).toBe('My brand');
    expect(proposal.layout).toBe('split');
    expect(proposal.visual.effect).toBe('lift');
    expect(proposalSchema.parse(JSON.parse(JSON.stringify(proposal)))).toEqual(proposal);
  });
  it('rejects invalid and duplicate sections and unsafe custom color values', () => {
    const proposal = preset(1);
    for (const visual of [{ ...proposal.visual, sections: ['hero','hero'] }, { ...proposal.visual, sections: ['gallery'] }, { ...proposal.visual, accent: 'url(https://example.com)' }]) {
      expect(proposalSchema.safeParse({ ...proposal, visual }).success).toBe(false);
    }
  });
  it('uses confirmed decisions only and does not treat suggested features as requirements', () => {
    const view = { requirements: [
      { topicId: 'pages', topic: 'Pages', label: 'confirmed', value: 'Home, Gallery and Contact' },
      { topicId: 'contact_form', topic: 'Contact', label: 'confirmed', value: 'No contact form' },
      { topicId: 'blog', topic: 'Blog', label: 'unclear', value: 'Blog' },
      { topicId: 'visual_style', topic: 'Visual style', label: 'confirmed', value: 'Brand colours #1A2B3C. No animations.' },
    ] } as unknown as ReturnType<typeof inspectBrief>;
    const c = designContext(view);
    expect(c.sections).toEqual(['hero','gallery']);
    expect(c.noMotion).toBe(true);
    expect(c.accent).toBe('#1A2B3C');
    expect(c.pages).toEqual(['Home','Gallery','Contact']);
    expect(c.evidence.map(item => item.label)).not.toContain('Blog');
  });
});
