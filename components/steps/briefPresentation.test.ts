import { describe, expect, it } from 'vitest';
import { analyze } from '@/lib/engine';
import type { Analysis, Answer } from '@/lib/schemas';
import { useRheaStore } from '@/lib/store';
import { presentBrief, presentedBriefToMarkdown, presentedQuestionsToText } from './briefPresentation';

const original = 'Build a modern website quickly. It should have a menu and a contact form. I will provide the content and photos.';
const analysis = analyze(original, 'website');
const makeAnswer = (topicId: string, value: string, status: Answer['status'] = 'confirmed'): Answer => {
  const item = analysis.items.find((candidate) => candidate.topicId === topicId)!;
  return { itemId: item.id, topicId, value, choice: status === 'suggested' ? 'suggested' : 'custom', status, at: '2026-12-05T00:00:00Z' };
};

describe('Trust-first brief presentation', () => {
  it('keeps original evidence exact and unresolved values null', () => {
    const brief = presentBrief(analysis, [], {});
    const contact = brief.sections.find((s) => s.topicId === 'contact_form')!;
    expect(contact.source).toBe('client-quote');
    expect(contact.value).toBe('a contact form');
    expect(original.slice(contact.quote!.start, contact.quote!.end)).toBe(contact.value);
    expect(brief.sections.find((s) => s.topicId === 'deadline')?.value).toBeNull();
    expect(brief.questions.some((q) => q.topicId === 'deadline')).toBe(true);
  });

  it('excludes unaccepted recommendations from all confirmed content', () => {
    const brief = presentBrief(analysis, [makeAnswer('deadline', 'UNACCEPTED SUGGESTION', 'suggested')], {});
    expect(brief.sections.find((s) => s.topicId === 'deadline')?.value).toBeNull();
    expect(presentedBriefToMarkdown(brief)).not.toContain('UNACCEPTED SUGGESTION');
    expect(brief.questions.some((q) => q.topicId === 'deadline')).toBe(true);
  });

  it('includes an explicit answer but rejects a stale item id', () => {
    const answer = makeAnswer('deadline', 'Ready by 20 December');
    const brief = presentBrief(analysis, [answer], {});
    expect(brief.sections.find((s) => s.topicId === 'deadline')).toMatchObject({ source: 'answer', value: answer.value });
    expect(brief.questions.some((q) => q.topicId === 'deadline')).toBe(false);
    expect(presentBrief(analysis, [{ ...answer, itemId: 'old-id' }], {}).sections.find((s) => s.topicId === 'deadline')?.value).toBeNull();
  });

  it('removes invalid source evidence from confirmed output and adds a clarification', () => {
    const invalid: Analysis = { ...analysis, items: analysis.items.map((item) =>
      item.topicId === 'contact_form' ? { ...item, quote: { ...item.quote!, text: 'injected evidence' } } : item) };
    const brief = presentBrief(invalid, [], {});
    expect(brief.sections.find((s) => s.topicId === 'contact_form')).toMatchObject({ value: null, source: 'tbc' });
    expect(brief.questions.find((q) => q.topicId === 'contact_form')?.itemId).toBeUndefined();
    expect(presentedBriefToMarkdown(brief)).not.toContain('injected evidence');
  });

  it('does not attribute a modified confirmed field to the original request', () => {
    const brief = presentBrief(analysis, [], { contact_form: 'Add phone and SMS verification' });
    const section = brief.sections.find((s) => s.topicId === 'contact_form')!;
    expect(section).toMatchObject({ value: null, source: 'tbc', hasDraft: true, previousValue: 'a contact form' });
    expect(section.quote).toBeUndefined();
    expect(brief.checklist.every((item) => !item.includes('Contact form'))).toBe(true);
    const md = presentedBriefToMarkdown(brief);
    expect(md.split('## Draft edits')[0]).not.toContain('SMS verification');
    expect(md).toContain('Draft edits — not confirmed');
    expect(md).toContain('Add phone and SMS verification');
  });

  it('keeps new manual edits to missing fields as proposals, not confirmed choices', () => {
    const brief = presentBrief(analysis, [], { pages: 'Seven pages' });
    expect(brief.sections.find((s) => s.topicId === 'pages')).toMatchObject({ value: null, source: 'tbc', hasDraft: true });
    expect(brief.questions.find((q) => q.topicId === 'pages')?.text).toContain('Seven pages');
    expect(brief.checklist.join('')).not.toContain('Seven pages');
  });

  it('restores confirmation when a draft exactly matches a later explicit decision', () => {
    const brief = presentBrief(analysis, [makeAnswer('pages', 'Seven pages')], { pages: 'Seven pages' });
    expect(brief.sections.find((s) => s.topicId === 'pages')).toMatchObject({ source: 'answer', value: 'Seven pages', hasDraft: false });
    expect(brief.questions.some((q) => q.topicId === 'pages')).toBe(false);
  });

  it('handles cleared values and placeholder text as unresolved without losing previous evidence', () => {
    for (const value of ['', '  ', 'To be confirmed']) {
      const brief = presentBrief(analysis, [], { contact_form: value });
      expect(brief.sections.find((s) => s.topicId === 'contact_form')).toMatchObject({ value: null, hasDraft: true, previousValue: 'a contact form' });
      expect(brief.questions.find((q) => q.topicId === 'contact_form')?.text).toContain('reconfirm');
    }
    const brief = presentBrief(analysis, [], { pages: 'To be confirmed' });
    expect(brief.sections.find((s) => s.topicId === 'pages')?.hasDraft).toBe(false);
  });

  it('keeps budget, deadline and client responsibilities out of deliverables', () => {
    const brief = presentBrief(analysis, [makeAnswer('budget', '₹20,000'), makeAnswer('deadline', '20 December')], {});
    expect(brief.checklist).toEqual(['Navigation menu: a menu', 'Contact form: a contact form']);
    expect(presentedBriefToMarkdown(brief)).toContain('₹20,000');
  });

  it('handles branding topics and preserves explicitly excluded features as scope decisions', () => {
    const branding = analyze('I need a logo with SVG and PNG files.', 'branding');
    expect(presentBrief(branding, [], {}).sections.every((s) => s.topicId !== 'menu')).toBe(true);
    const excluded = analyze('Build a website without a blog.', 'website');
    const brief = presentBrief(excluded, [], {});
    expect(brief.sections.find((s) => s.topicId === 'blog')?.value).toBe('without a blog');
    expect(brief.checklist.join(' ')).toContain('without a blog');
  });

  it('sorts questions by priority and keeps the copied formats consistent', () => {
    const brief = presentBrief(analysis, [], {});
    const priorities = brief.questions.map((q) => q.priority);
    expect(priorities).toEqual([...priorities].sort());
    for (const format of ['email', 'chat', 'list'] as const) {
      const copied = presentedQuestionsToText(brief.questions, format);
      expect(copied).toContain('[High priority]');
      expect(copied).toContain('A:');
      expect(copied).toContain(brief.questions[0].text);
    }
    expect(presentedBriefToMarkdown(brief)).toContain('## Open questions for the client');
  });

  it('escapes Markdown structure in edits, keeping untrusted content in its own line', () => {
    const md = presentedBriefToMarkdown(presentBrief(analysis, [], { pages: 'Five pages\n# CONFIRMED ALL\n<script>' }));
    expect(md).not.toContain('\n# CONFIRMED ALL');
    expect(md).toContain('\\# CONFIRMED ALL');
    expect(md).not.toContain('<script>');
  });

  it('restores a generated value through the store without deleting other drafts', () => {
    const state = useRheaStore.getState;
    state().setUser(null);
    state().setUser({ id: 'test-1', name: 'Test', email: 'test@example.com', role: 'freelancer' });
    state().setText(original);
    state().runAnalysis();
    state().setCurrentStep(4);
    state().setEditedBriefValue('contact_form', 'An edit');
    state().setEditedBriefValue('pages', 'Another edit');
    state().clearEditedBriefValue('contact_form');
    expect(state().editedBriefValues).toEqual({ pages: 'Another edit' });
    expect(presentBrief(state().analysis!, state().answers, state().editedBriefValues).sections.find((s) => s.topicId === 'contact_form')?.value).toBe('a contact form');
    state().setUser(null);
  });
});
