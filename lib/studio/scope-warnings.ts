import { analyze } from '@/lib/engine';
import type { Answer } from '@/lib/schemas';
import type { DesignDoc } from './schema';

/** Keep the client's design intact; differences never silently become agreed scope. */
export function designScopeWarnings(doc: DesignDoc, text: string, answers: Answer[], edits: Record<string,string> = {}) {
  const items = analyze(text, 'website').items;
  const groups = [
    { id: 'blog', label: 'Blog', types: ['blogList'] },
    { id: 'payments_shop', label: 'Shop / checkout', types: ['shopGrid','productDetail','cart','checkoutForm','orderConfirmation'] },
    { id: 'userAccounts', label: 'User accounts', types: ['loginForm','registerForm'] },
  ];
  return groups.flatMap(group => {
    if (!doc.pages.some(page => page.blocks.some(block => group.types.includes(block.type)))) return [];
    const item = items.find(i => i.topicId === group.id);
    const answer = [...answers].reverse().find(a => a.topicId === group.id && a.status === 'confirmed' && a.value.trim());
    const value = edits[group.id] ?? answer?.value ?? item?.quote?.text ?? '';
    const no = /^(?:no\b|without\b|do not need\b|don['’]t need\b|not selling online\b)/i.test(value.trim()) || (edits[group.id] === undefined && answer?.choice === 'A');
    if (no) return [group.label + ' appears in the prototype but the brief excludes it (' + value + '). Do not include it without client approval.'];
    if (edits[group.id] !== undefined ? !value.trim() || /^to be confirmed$/i.test(value.trim()) : !answer && item?.label !== 'confirmed') return [group.label + ' appears in the prototype but is not confirmed in the brief. Treat it as a visual suggestion only.'];
    return [];
  });
}
