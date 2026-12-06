import { z } from 'zod';

export const InventorySchema = z.object({
  source: z.literal('rhea-inspector'),
  type: z.literal('inventory'),
  title: z.string().max(200),
  hasViewportMeta: z.boolean(),
  elements: z.array(z.object({
    id: z.string().regex(/^r[0-9]+$/),
    tag: z.string().max(20),
    text: z.string().max(80),
    href: z.string().max(300).optional(),
    inputType: z.string().max(30).optional(),
    name: z.string().max(60).optional(),
    within: z.enum(['nav', 'header', 'footer', 'main', 'other']),
  })).max(500),
});

export type Inventory = z.infer<typeof InventorySchema>;

export interface DeliveryCheckResult {
  verdict: 'found' | 'partial' | 'not_found';
  elementIds: string[];
  evidence: string;
}

export function checkNavigation(inventory: Inventory): DeliveryCheckResult {
  const nav = inventory.elements.filter((element) => element.tag === 'nav');
  const headerLinks = inventory.elements.filter((element) => element.within === 'header' && element.tag === 'a');
  const ids = [...nav, ...headerLinks].map((element) => element.id);
  if (nav.length > 0) {
    return { verdict: 'found', elementIds: [...new Set(ids)].slice(0, 10), evidence: 'A navigation element was found.' };
  }
  return ids.length >= 3
    ? { verdict: 'found', elementIds: [...new Set(ids)].slice(0, 10), evidence: 'Navigation element or linked header found.' }
    : { verdict: 'not_found', elementIds: [], evidence: 'No navigation element or header with at least three links found.' };
}

export function checkContactForm(inventory: Inventory): DeliveryCheckResult {
  const formIds = inventory.elements.filter((element) => element.tag === 'form').map((element) => element.id);
  const inputs = inventory.elements.filter((element) => element.tag === 'input' || element.tag === 'textarea');
  const emailInput = inputs.some((element) => element.inputType === 'email' || element.name?.toLowerCase().includes('email') || element.text.toLowerCase().includes('email'));
  const messageInput = inputs.some((element) => element.tag === 'textarea' || element.name?.toLowerCase().includes('message') || element.text.toLowerCase().includes('message'));
  const submit = inventory.elements.some((element) => element.tag === 'button' || (element.tag === 'input' && element.inputType === 'submit'));
  const score = Number(formIds.length > 0) + Number(emailInput) + Number(messageInput) + Number(submit);
  if (score >= 4) return { verdict: 'found', elementIds: [...new Set([...formIds, ...inputs.map((element) => element.id)])].slice(0, 10), evidence: 'Form, email input, message field and submit control found.' };
  if (score >= 2) return { verdict: 'partial', elementIds: [...formIds, ...inputs.map((element) => element.id)].slice(0, 10), evidence: 'The contact form is incomplete.' };
  return { verdict: 'not_found', elementIds: [], evidence: 'No contact form found.' };
}

export function checkMobileFriendly(inventory: Inventory): DeliveryCheckResult {
  return inventory.hasViewportMeta
    ? { verdict: 'found', elementIds: [], evidence: 'A viewport meta element is present.' }
    : { verdict: 'not_found', elementIds: [], evidence: 'No viewport meta element was found.' };
}

export function checkKeyword(inventory: Inventory, keywords: string[]): DeliveryCheckResult {
  const matches = inventory.elements.filter((element) => {
    const searchable = `${element.text} ${element.href ?? ''}`.toLowerCase();
    return keywords.some((keyword) => searchable.includes(keyword.toLowerCase()));
  });
  return matches.length
    ? { verdict: 'found', elementIds: matches.map((element) => element.id).slice(0, 10), evidence: `Matched: ${keywords.join(', ')}.` }
    : { verdict: 'not_found', elementIds: [], evidence: `No visible text or link matched ${keywords.join(', ')}.` };
}
