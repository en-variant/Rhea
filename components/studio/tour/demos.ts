import { setNativeValue, type DemoFn } from './demoKit';

const byText = (
  root: ParentNode | null | undefined,
  re: RegExp,
) =>
  [...(
    root?.querySelectorAll<HTMLElement>(
      'button,[role="tab"],[role="menuitem"]',
    ) ?? []
  )].find((button) =>
    re.test(`${button.textContent ?? ''} ${button.getAttribute('aria-label') ?? ''}`),
  );

export const DEMOS: Record<string, DemoFn> = {
  stepper: async (d) => {
    const labels = [
      '1. Look: style and colours',
      '2. Pages: add and edit sections',
      '3. Check and save: review and export',
    ];
    for (let i = 0; i < 3; i++) {
      const tab =
        d.$(`[data-tour="stepper"] button:nth-of-type(${i + 1})`) ??
        d.$(`[data-tour="stepper"] > *:nth-child(${i + 1})`);
      if (tab) d.cueEl(tab, labels[i]);
      await d.sleep(1300);
    }
    d.clearCue();
  },

  'look-cards': async (d) => {
    const cards = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-tour="look-cards"] [data-tour-look-id]',
      ),
    ].slice(0, 4);
    for (const card of cards) {
      const name =
        card.querySelector('h3,h4,[data-look-name]')?.textContent?.trim() ??
        'this look';
      d.cueEl(card, `Previewing: ${name}`);
      await d.sleep(450);
      d.click(card);
      await d.settle();
      await d.sleep(900);
    }
    d.clearCue();
  },

  'suggest-match': async (d) => {
    const root = d.$('[data-tour="suggest-match"]');
    const opener = byText(root, /suggest matching/i);
    if (!opener) return;
    d.cueEl(opener, 'Suggest matching colours');
    await d.sleep(700);
    d.click(opener);
    const panel = await d.waitFor('[data-tour="suggest-match-panel"]', 1500);
    if (!panel) return;
    d.clearCue();
    d.retarget('[data-tour="suggest-match"]');
    await d.settle('[data-tour="suggest-match"]', 200);
    for (const kind of ['lively', 'balanced', 'calm'] as const) {
      const button = byText(panel, new RegExp(kind, 'i'));
      if (button) {
        d.cueEl(button, `${kind[0].toUpperCase()}${kind.slice(1)} match`);
        await d.sleep(500);
        d.click(button);
      } else {
        const s = d.store();
        s.applyMainColour(s.doc?.tokens.colors.primary ?? '#1F4D3A', kind);
        d.mutated();
      }
      await d.settle();
      await d.sleep(1000);
    }
    d.clearCue();
    d.click(opener);
    await d.sleep(500);
  },

  fonts: async (d) => {
    const buttons = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-tour="fonts"] .grid.grid-cols-2 button',
      ),
    ].slice(0, 4);
    for (const button of buttons) {
      d.cueEl(
        button,
        `Font: ${button.textContent?.trim().replace(/\s+/g, ' ') ?? ''}`,
      );
      await d.sleep(400);
      d.click(button);
      await d.settle();
      await d.sleep(800);
    }
    d.clearCue();
  },

  advanced: async (d) => {
    d.clearCue();
    d.store().setAdvancedOpen(true);
    const panel = await d.waitFor('[data-tour="advanced-panel"]', 1500);
    if (panel) {
      d.retarget('[data-tour="advanced-panel"]');
      await d.settle('[data-tour="advanced-panel"]', 200);
    }
    await d.sleep(2200);
    d.retarget(null);
    d.store().setAdvancedOpen(false);
    await d.sleep(500);
  },

  'page-list': async (d) => {
    const root = d.$('[data-tour="page-list"]');
    if (!root) return;
    const items: [HTMLElement | null | undefined, string][] = [
      [
        byText(root, /^\s*home/i) ?? root.querySelector<HTMLElement>('button'),
        'Click a page to edit it',
      ],
      [byText(root, /rename/i), 'Rename: change the page name shown in your menu'],
      [byText(root, /more|options|\u22EE/i), 'More: copy, delete or move this page'],
      [byText(root, /add page/i), 'Add page: a new page joins your menu'],
    ];
    for (const [el, label] of items) {
      if (el) {
        d.cueEl(el, label);
        await d.sleep(1500);
      }
    }
    d.clearCue();
  },

  'section-toolbar': async (d) => {
    const toolbar = await d.waitFor('[data-tour="section-toolbar"]', 1200);
    if (!toolbar) return;
    await d.settle('[data-tour="section-toolbar"]', 200);
    const steps: [RegExp, string][] = [
      [/move down/i, 'Move down'],
      [/move up/i, 'Move up'],
      [/copy|duplicate/i, 'Copy: adds a duplicate right below'],
      [/remove|delete/i, 'Remove: Undo brings it back'],
    ];
    for (const [re, label] of steps) {
      const button = byText(toolbar, re);
      if (!button) continue;
      d.cueEl(button, label);
      await d.sleep(500);
      d.click(button);
      await d.settle();
      await d.sleep(800);
    }
    d.clearCue();
  },

  'picker-search': async (d) => {
    d.store().setPickerOpen(true);
    const input = await d.waitFor<HTMLInputElement>(
      '[data-tour="picker-search"] input',
      1500,
    );
    if (!input) return;
    await d.settle('[data-tour="picker-search"]', 200);
    for (const word of ['menu', 'pay']) {
      await d.type(input, word);
      await d.sleep(1300);
      setNativeValue(input, '');
      await d.sleep(500);
    }
  },
};
