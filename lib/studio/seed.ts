import websiteTopics from '@/data/website.json';
import type { Analysis, Answer, ChecklistTopic } from '@/lib/schemas';
import { createDefaultBlock } from './blocks';
import { derivePalette } from './color';
import { newId } from './ids';
import { STUDIO_LOOKS } from './looks';
import { planLayout, type LayoutPlan } from './plan';
import type {
  Block,
  BlockType,
  DesignDoc,
  HeaderBlock,
  Page,
  Socket,
  Tokens,
} from './schema';
import {
  understandRequest,
  type BusinessTypeId,
  type Confidence,
  type MoodId,
  type Understanding,
} from './understand';
import {
  BOLD_EXPRESSIVE_TOKENS,
  CLEAN_MINIMAL_TOKENS,
  cloneTokens,
  getNeutralDefaultTokens,
} from './styles';

const TOPICS = websiteTopics as ChecklistTopic[];
const TOPIC_MAP = new Map<string, ChecklistTopic>(TOPICS.map((t) => [t.id, t]));

export const STUDIO_TOPIC_IDS = {
  visualStyle: 'visual_style',
  pages: 'pages',
  menu: 'menu',
  contactForm: 'contact_form',
  blog: 'blog',
  shop: 'payments_shop',
  userAccounts: 'userAccounts',
} as const;

export interface SeedOptions {
  siteName?: string;
  now?: string;
  requestText?: string;
  clientBusinessType?: BusinessTypeId;
  aiClassification?: {
    businessType: BusinessTypeId;
    moods: MoodId[];
    confidence: Confidence;
  };
}

function getConfirmedAnswerMap(answers: Answer[]): Map<string, Answer> {
  const map = new Map<string, Answer>();
  for (const answer of answers) {
    if (answer.status === 'confirmed' && answer.value.trim().length > 0) {
      map.set(answer.topicId, answer);
    }
  }
  return map;
}

function formatRuleNote(topic: ChecklistTopic, optionTitle: string, whatWasAdded: string): string {
  const raw = `Because you chose "${optionTitle}" for ${topic.topic}: ${whatWasAdded}`;
  return raw.slice(0, 140);
}

/** djb2 hash over sorted [topicId, label, answer option id or custom text] for every topic. */
export function computeSeedHash(analysis: Analysis | null, answers: Answer[]): string {
  const itemByTopic = new Map(
    (analysis?.items ?? []).map((item) => [item.topicId, item]),
  );
  const answerByTopic = getConfirmedAnswerMap(answers);

  const allTopicIds = new Set<string>(TOPICS.map((t) => t.id));
  for (const id of itemByTopic.keys()) allTopicIds.add(id);
  for (const id of answerByTopic.keys()) allTopicIds.add(id);

  const sortedIds = Array.from(allTopicIds).sort();
  const payload = sortedIds.map((topicId) => {
    const label = itemByTopic.get(topicId)?.label ?? 'missing';
    const ans = answerByTopic.get(topicId);
    const ansValue = ans
      ? ans.choice === 'custom'
        ? ans.value.trim()
        : ans.choice
      : null;
    return [topicId, label, ansValue];
  });

  const json = JSON.stringify(payload);
  let hash = 5381;
  for (let i = 0; i < json.length; i++) {
    hash = ((hash << 5) + hash + json.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

export function resolveStyleTokens(answers: Answer[]): {
  tokens: Tokens;
  note: string | null;
} {
  const answerMap = getConfirmedAnswerMap(answers);
  const styleTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.visualStyle);
  const ans = answerMap.get(STUDIO_TOPIC_IDS.visualStyle);

  if (!styleTopic || !ans || ans.choice === 'custom') {
    return {
      tokens: getNeutralDefaultTokens(),
      note: 'Style not decided: neutral starting point.',
    };
  }

  if (ans.choice === 'B') {
    const opt = styleTopic.options.find((o) => o.id === 'B');
    return {
      tokens: cloneTokens(BOLD_EXPRESSIVE_TOKENS),
      note: opt
        ? formatRuleNote(styleTopic, opt.title, 'Bold and expressive style applied.')
        : null,
    };
  }

  const opt = styleTopic.options.find((o) => o.id === 'A');
  return {
    tokens: cloneTokens(CLEAN_MINIMAL_TOKENS),
    note: opt
      ? formatRuleNote(styleTopic, opt.title, 'Clean and minimal style applied.')
      : null,
  };
}

function insertBeforeFooter(page: Page, block: Block): void {
  const footerIndex = page.blocks.findIndex((b) => b.type === 'footer');
  if (footerIndex === -1) {
    page.blocks.push(block);
  } else {
    page.blocks.splice(footerIndex, 0, block);
  }
}

function insertAfterBlock(page: Page, afterBlockId: string | null, block: Block): void {
  if (!afterBlockId) {
    insertBeforeFooter(page, block);
    return;
  }
  const idx = page.blocks.findIndex((b) => b.id === afterBlockId);
  if (idx === -1) {
    insertBeforeFooter(page, block);
  } else {
    page.blocks.splice(idx + 1, 0, block);
  }
}

export function buildDocFromPlan(
  understanding: Understanding,
  plan: LayoutPlan,
  analysis: Analysis | null,
  answers: Answer[],
  options: SeedOptions = {},
): DesignDoc {
  const siteName = options.siteName?.trim() || 'Your site name';
  const now = options.now ?? new Date().toISOString();

  const lookPreset =
    STUDIO_LOOKS.find((l) => l.id === plan.look) ?? STUDIO_LOOKS[0];
  const tokens = cloneTokens(lookPreset.tokens);
  const harmony =
    plan.look === 'boldExpressive'
      ? 'complement'
      : plan.look === 'warmFriendly'
        ? 'analogous'
        : 'mono';
  const derived = derivePalette({
    main: plan.palette.main,
    harmony,
    scheme: plan.palette.scheme,
    linkGradient: true,
  });

  tokens.colors = {
    primary: derived.primary,
    secondary: derived.secondary,
    accent: derived.accent,
    background: derived.bg,
    surface: derived.surface,
    text: derived.text,
    muted: derived.textMuted,
    border: derived.border,
  };
  tokens.gradient = {
    ...tokens.gradient,
    stops: [
      { color: derived.heroFrom, pos: 0 },
      { color: derived.heroTo, pos: 100 },
    ],
  };

  const pages: Page[] = plan.pages.slice(0, 8).map((pagePlan, idx) => {
    const blocks: Block[] = [
      createDefaultBlock('header', { siteName, starter: true }),
    ];
    if (idx === 0) {
      const hero = createDefaultBlock('hero', { siteName, starter: true });
      if (hero.type === 'hero' && plan.photoCategory) {
        hero.variant = 'imageRight';
        hero.props.headline = `${plan.typeLabel}, crafted with care`;
      }
      hero.planLevel = 'starter';
      blocks.push(hero);
    }
    for (const pb of pagePlan.blocks) {
      const created = createDefaultBlock(pb.sectionKey as BlockType, { siteName });
      if (pb.variant && created.type === 'features' && pb.variant === 'services') {
        created.variant = 'cards';
      }
      created.planLevel = pb.level;
      created.planReason = pb.reason.slice(0, 180);
      blocks.push(created);
    }
    blocks.push(createDefaultBlock('footer', { siteName, starter: true }));
    return {
      id: newId('p'),
      name: pagePlan.name.slice(0, 24),
      blocks: blocks.slice(0, 20),
    };
  });

  if (pages.length === 0) {
    pages.push({
      id: newId('p'),
      name: 'Home',
      blocks: [
        createDefaultBlock('header', { siteName, starter: true }),
        createDefaultBlock('hero', { siteName, starter: true }),
        createDefaultBlock('footer', { siteName, starter: true }),
      ],
    });
  }

  return {
    v: 2,
    seed: {
      hash: computeSeedHash(analysis, answers),
      at: now,
      notes: plan.notes.map((n) => n.text.slice(0, 140)).slice(0, 30),
    },
    tokens,
    colorSystem: {
      look: plan.look,
      mainSource: understanding.explicitColours.length > 0 ? 'client' : 'look',
      harmony,
      scheme: plan.palette.scheme,
      manual: [],
      linkGradient: true,
    },
    plan: {
      understanding,
      plan,
    },
    touched: {
      colors: false,
      gradient: false,
      typography: false,
      shape: false,
      buttons: false,
      inputs: false,
      layout: false,
    },
    pages,
    activePageId: pages[0].id,
    sockets: [],
    ignoredMismatches: [],
  };
}

export function seedFromAnswers(
  analysis: Analysis | null,
  answers: Answer[],
  options: SeedOptions = {},
): DesignDoc {
  if (options.requestText !== undefined) {
    const understanding = understandRequest(
      options.requestText,
      analysis,
      answers,
      {
        clientBusinessType: options.clientBusinessType,
        aiClassification: options.aiClassification,
      },
    );
    const plan = planLayout(understanding, analysis, answers, {
      requestText: options.requestText,
    });
    return buildDocFromPlan(understanding, plan, analysis, answers, options);
  }
  const siteName = (options.siteName ?? '').trim().slice(0, 30) || 'Your site name';
  const now = options.now ?? new Date().toISOString();
  const answerMap = getConfirmedAnswerMap(answers);
  const notes: string[] = [];

  // 7.2 Tokens
  const { tokens, note: styleNote } = resolveStyleTokens(answers);
  if (styleNote) notes.push(styleNote);

  // 7.3 Pages
  const pagesTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.pages);
  const pagesAns = answerMap.get(STUDIO_TOPIC_IDS.pages);
  let pageCount = 1;
  if (pagesTopic && pagesAns) {
    if (pagesAns.choice === 'A') pageCount = 1;
    else if (pagesAns.choice === 'B') pageCount = 5;
    else if (pagesAns.choice === 'C') pageCount = 8;

    const opt = pagesTopic.options.find((o) => o.id === pagesAns.choice);
    if (opt) {
      notes.push(formatRuleNote(pagesTopic, opt.title, `${pageCount} page(s) created.`));
    }
  }

  const pages: Page[] = [];
  for (let i = 0; i < pageCount; i++) {
    const name = i === 0 ? 'Home' : `Page ${i + 1}`;
    const blocks: Block[] = [
      createDefaultBlock('header', { siteName, starter: true }),
    ];
    if (i === 0) {
      blocks.push(createDefaultBlock('hero', { siteName, starter: true }));
    }
    blocks.push(createDefaultBlock('footer', { siteName, starter: true }));
    pages.push({
      id: newId('p'),
      name,
      blocks,
    });
  }

  // 7.5 Navigation
  const menuTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.menu);
  const menuAns = answerMap.get(STUDIO_TOPIC_IDS.menu);
  let navStyle: 'links' | 'dropdown' = 'links';
  if (menuTopic && menuAns) {
    if (menuAns.choice === 'B' || menuAns.choice === 'C') {
      navStyle = 'dropdown';
    }
    const opt = menuTopic.options.find((o) => o.id === menuAns.choice);
    if (opt) {
      if (menuAns.choice === 'C') {
        notes.push('Mega menu is shown as a dropdown in this reference.');
      } else {
        notes.push(
          formatRuleNote(menuTopic, opt.title, `navigation uses ${navStyle} style.`),
        );
      }
    }
  }

  for (const page of pages) {
    const header = page.blocks.find((b): b is HeaderBlock => b.type === 'header');
    if (header) {
      header.props.navStyle = navStyle;
    }
  }

  const sockets: Socket[] = [];
  const firstPage = pages[0];
  const lastPage = pages[pages.length - 1];
  const heroBlock = firstPage.blocks.find((b) => b.type === 'hero') ?? firstPage.blocks[0];

  // 7.6 Contact form
  const contactTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.contactForm);
  const contactAns = answerMap.get(STUDIO_TOPIC_IDS.contactForm);
  if (contactTopic) {
    if (contactAns && (contactAns.choice === 'A' || contactAns.choice === 'B')) {
      const block = createDefaultBlock('contactForm', {
        siteName,
        fromTopicId: STUDIO_TOPIC_IDS.contactForm,
      });
      if (block.type === 'contactForm' && contactAns.choice === 'B') {
        block.variant = 'detailed';
        block.props.fields = ['name', 'email', 'phone', 'service', 'budget', 'message'];
      }
      insertBeforeFooter(lastPage, block);
      const opt = contactTopic.options.find((o) => o.id === contactAns.choice);
      if (opt) {
        notes.push(
          formatRuleNote(contactTopic, opt.title, `${block.variant} contact form added.`),
        );
      }
    } else if (!contactAns) {
      const footerIdx = lastPage.blocks.findIndex((b) => b.type === 'footer');
      const beforeFooter = footerIdx > 0 ? lastPage.blocks[footerIdx - 1] : null;
      sockets.push({
        id: newId('s'),
        topicId: STUDIO_TOPIC_IDS.contactForm,
        label: 'Contact form: not decided yet',
        accepts: ['contactForm'],
        pageId: lastPage.id,
        afterBlockId: beforeFooter?.id ?? null,
      });
    }
  }

  // 7.7 Blog
  const blogTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.blog);
  const blogAns = answerMap.get(STUDIO_TOPIC_IDS.blog);
  let placedBlogBlock: Block | null = null;
  if (blogTopic) {
    if (blogAns && (blogAns.choice === 'B' || blogAns.choice === 'C')) {
      const block = createDefaultBlock('blogList', {
        siteName,
        fromTopicId: STUDIO_TOPIC_IDS.blog,
      });
      if (block.type === 'blogList') {
        if (blogAns.choice === 'B') {
          block.variant = 'cards';
          block.props.count = 3;
        } else {
          block.variant = 'list';
          block.props.count = 4;
        }
      }
      insertAfterBlock(firstPage, heroBlock.id, block);
      placedBlogBlock = block;
      const opt = blogTopic.options.find((o) => o.id === blogAns.choice);
      if (opt) {
        notes.push(formatRuleNote(blogTopic, opt.title, 'blog list added.'));
      }
    } else if (!blogAns) {
      sockets.push({
        id: newId('s'),
        topicId: STUDIO_TOPIC_IDS.blog,
        label: 'Blog: not decided yet',
        accepts: ['blogList'],
        pageId: firstPage.id,
        afterBlockId: heroBlock.id,
      });
    }
  }

  // 7.8 Shop
  const shopTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.shop);
  const shopAns = answerMap.get(STUDIO_TOPIC_IDS.shop);
  if (shopTopic) {
    if (shopAns && (shopAns.choice === 'B' || shopAns.choice === 'C')) {
      const block = createDefaultBlock('shopGrid', {
        siteName,
        fromTopicId: STUDIO_TOPIC_IDS.shop,
      });
      if (block.type === 'shopGrid') {
        block.variant = 'grid3';
        block.props.buttonLabel =
          shopAns.choice === 'B' ? 'Request quote' : 'Add to cart';
      }
      const anchorId = placedBlogBlock?.id ?? heroBlock.id;
      insertAfterBlock(firstPage, anchorId, block);
      const opt = shopTopic.options.find((o) => o.id === shopAns.choice);
      if (opt) {
        notes.push(formatRuleNote(shopTopic, opt.title, 'shop grid added.'));
      }
    } else if (!shopAns) {
      sockets.push({
        id: newId('s'),
        topicId: STUDIO_TOPIC_IDS.shop,
        label: 'Shop: not decided yet',
        accepts: ['shopGrid'],
        pageId: firstPage.id,
        afterBlockId: placedBlogBlock?.id ?? heroBlock.id,
      });
    }
  }

  // 7.9 Accounts
  const accountsTopic = TOPIC_MAP.get(STUDIO_TOPIC_IDS.userAccounts);
  const accountsAns = answerMap.get(STUDIO_TOPIC_IDS.userAccounts);
  if (accountsTopic) {
    if (accountsAns && accountsAns.choice === 'B') {
      const loginBlock = createDefaultBlock('loginForm', {
        siteName,
        fromTopicId: STUDIO_TOPIC_IDS.userAccounts,
      });
      const registerBlock = createDefaultBlock('registerForm', {
        siteName,
        fromTopicId: STUDIO_TOPIC_IDS.userAccounts,
      });

      if (pages.length + 2 <= 8) {
        const loginHeader = createDefaultBlock('header', { siteName, starter: true });
        if (loginHeader.type === 'header') loginHeader.props.navStyle = navStyle;
        const registerHeader = createDefaultBlock('header', { siteName, starter: true });
        if (registerHeader.type === 'header') registerHeader.props.navStyle = navStyle;

        pages.push({
          id: newId('p'),
          name: 'Login',
          blocks: [
            loginHeader,
            loginBlock,
            createDefaultBlock('footer', { siteName, starter: true }),
          ],
        });
        pages.push({
          id: newId('p'),
          name: 'Register',
          blocks: [
            registerHeader,
            registerBlock,
            createDefaultBlock('footer', { siteName, starter: true }),
          ],
        });
      } else {
        insertBeforeFooter(lastPage, loginBlock);
        insertBeforeFooter(lastPage, registerBlock);
      }

      const opt = accountsTopic.options.find((o) => o.id === 'B');
      if (opt) {
        notes.push(
          formatRuleNote(accountsTopic, opt.title, 'Login and Register added.'),
        );
      }
    } else if (!accountsAns) {
      const footerIdx = lastPage.blocks.findIndex((b) => b.type === 'footer');
      const beforeFooter = footerIdx > 0 ? lastPage.blocks[footerIdx - 1] : null;
      sockets.push({
        id: newId('s'),
        topicId: STUDIO_TOPIC_IDS.userAccounts,
        label: 'Accounts: not decided yet',
        accepts: ['loginForm', 'registerForm'],
        pageId: lastPage.id,
        afterBlockId: beforeFooter?.id ?? null,
      });
    }
  }

  return {
    v: 2,
    seed: {
      hash: computeSeedHash(analysis, answers),
      at: now,
      notes: notes.slice(0, 30),
    },
    tokens,
    colorSystem: {
      look: 'cleanMinimal',
      mainSource: 'look',
      harmony: 'mono',
      scheme: 'light',
      manual: [],
      linkGradient: true,
    },
    touched: {
      colors: false,
      gradient: false,
      typography: false,
      shape: false,
      buttons: false,
      inputs: false,
      layout: false,
    },
    pages,
    activePageId: pages[0].id,
    sockets: sockets.slice(0, 20),
    ignoredMismatches: [],
    plan: null,
  };
}
