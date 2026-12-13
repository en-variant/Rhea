import { describe, expect, it } from 'vitest';
import type { Answer } from '@/lib/schemas';
import { parseDesignDoc } from '@/lib/studio/schema';
import { computeSeedHash, seedFromAnswers } from '@/lib/studio/seed';
import { CLEAN_MINIMAL_TOKENS } from '@/lib/studio/styles';

function ans(
  topicId: string,
  choice: Answer['choice'],
  value = 'Selected',
): Answer {
  return {
    itemId: `item_${topicId}`,
    topicId,
    choice,
    value,
    status: 'confirmed',
    at: '2026-12-12T00:00:00.000Z',
  };
}

describe('Studio seedFromAnswers', () => {
  it('seeds worked example: basic contact form, simple nav, one scrolling page', () => {
    const doc = seedFromAnswers(null, [
      ans('contact_form', 'A', 'Basic contact form'),
      ans('menu', 'A', 'Simple navigation'),
      ans('pages', 'A', 'One scrolling page'),
    ]);

    expect(parseDesignDoc(doc).ok).toBe(true);
    expect(doc.pages).toHaveLength(1);
    expect(doc.pages[0].name).toBe('Home');
    expect(doc.pages[0].blocks.map((b) => b.type)).toEqual([
      'header',
      'hero',
      'contactForm',
      'footer',
    ]);
    const contact = doc.pages[0].blocks[2];
    expect(contact.type === 'contactForm' && contact.variant).toBe('basic');
  });

  it('creates a contactForm socket when contact form is unanswered', () => {
    const doc = seedFromAnswers(null, [
      ans('menu', 'A', 'Simple navigation'),
      ans('pages', 'A', 'One scrolling page'),
    ]);

    expect(parseDesignDoc(doc).ok).toBe(true);
    expect(doc.pages[0].blocks.map((b) => b.type)).toEqual([
      'header',
      'hero',
      'footer',
    ]);
    expect(doc.sockets.some((s) => s.topicId === 'contact_form')).toBe(true);
  });

  it('adds Login and Register pages when userAccounts is B', () => {
    const doc = seedFromAnswers(null, [
      ans('pages', 'A', 'One scrolling page'),
      ans('userAccounts', 'B', 'Yes, visitors create accounts'),
    ]);

    expect(parseDesignDoc(doc).ok).toBe(true);
    expect(doc.pages.map((p) => p.name)).toEqual(['Home', 'Login', 'Register']);
    expect(doc.pages[1].blocks.some((b) => b.type === 'loginForm')).toBe(true);
    expect(doc.pages[2].blocks.some((b) => b.type === 'registerForm')).toBe(true);
  });

  it('maps mega menu to dropdown and adds the mega menu note', () => {
    const doc = seedFromAnswers(null, [ans('menu', 'C', 'Mega menu')]);
    const header = doc.pages[0].blocks[0];
    expect(header.type === 'header' && header.props.navStyle).toBe('dropdown');
    expect(doc.seed.notes).toContain(
      'Mega menu is shown as a dropdown in this reference.',
    );
  });

  it('uses neutral default and note when visual_style is unanswered or custom', () => {
    const unanswered = seedFromAnswers(null, []);
    expect(unanswered.tokens).toEqual(CLEAN_MINIMAL_TOKENS);
    expect(unanswered.seed.notes).toContain(
      'Style not decided: neutral starting point.',
    );

    const custom = seedFromAnswers(null, [
      ans('visual_style', 'custom', 'Warm rustic'),
    ]);
    expect(custom.tokens).toEqual(CLEAN_MINIMAL_TOKENS);
    expect(custom.seed.notes).toContain(
      'Style not decided: neutral starting point.',
    );
  });

  it('changes seed.hash only when an answer or analysis label changes', () => {
    const a1 = [ans('pages', 'A', 'One scrolling page')];
    const a2 = [ans('pages', 'B', 'Five pages')];
    const h1 = computeSeedHash(null, a1);
    const h1Repeat = computeSeedHash(null, [...a1]);
    const h2 = computeSeedHash(null, a2);

    expect(h1).toBe(h1Repeat);
    expect(h1).not.toBe(h2);
  });
});
