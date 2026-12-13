import type { Answer } from '@/lib/schemas';
import type { Block, DesignDoc } from './schema';
import { STUDIO_TOPIC_IDS } from './seed';

export type MismatchKind =
  | 'missing_block'
  | 'extra_block'
  | 'count_differs'
  | 'unfilled_socket';

export interface Mismatch {
  topicId: string;
  kind: MismatchKind;
  expected: string;
  actual: string;
}

function getConfirmedAnswers(answers: Answer[]): Map<string, Answer> {
  const map = new Map<string, Answer>();
  for (const a of answers) {
    if (a.status === 'confirmed' && a.value.trim().length > 0) {
      map.set(a.topicId, a);
    }
  }
  return map;
}

function allBlocks(doc: DesignDoc): Block[] {
  return doc.pages.flatMap((p) => p.blocks);
}

export function compareDesignToAnswers(
  doc: DesignDoc,
  answers: Answer[],
): Mismatch[] {
  const mismatches: Mismatch[] = [];
  const answerMap = getConfirmedAnswers(answers);
  const blocks = allBlocks(doc);

  // 1. Pages
  const pagesAns = answerMap.get(STUDIO_TOPIC_IDS.pages);
  const accountsAns = answerMap.get(STUDIO_TOPIC_IDS.userAccounts);
  if (pagesAns && (pagesAns.choice === 'A' || pagesAns.choice === 'B' || pagesAns.choice === 'C')) {
    const basePages = pagesAns.choice === 'A' ? 1 : pagesAns.choice === 'B' ? 5 : 8;
    const expectedPages = Math.min(8, basePages + (accountsAns?.choice === 'B' ? 2 : 0));
    if (doc.pages.length !== expectedPages) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.pages,
        kind: 'count_differs',
        expected: `${expectedPages} page(s)`,
        actual: `${doc.pages.length} page(s)`,
      });
    }
  }

  // 2. Navigation
  const menuAns = answerMap.get(STUDIO_TOPIC_IDS.menu);
  if (menuAns && (menuAns.choice === 'A' || menuAns.choice === 'B' || menuAns.choice === 'C')) {
    const expectedNav = menuAns.choice === 'A' ? 'links' : 'dropdown';
    const headers = blocks.filter((b) => b.type === 'header');
    if (headers.length === 0) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.menu,
        kind: 'missing_block',
        expected: `header (${expectedNav})`,
        actual: 'none',
      });
    } else if (headers.some((h) => h.props.navStyle !== expectedNav)) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.menu,
        kind: 'missing_block',
        expected: `header (${expectedNav})`,
        actual: headers.map((h) => h.props.navStyle).join(', '),
      });
    }
  }

  // 3. Contact form
  const contactAns = answerMap.get(STUDIO_TOPIC_IDS.contactForm);
  const contactBlocks = blocks.filter((b) => b.type === 'contactForm');
  if (contactAns && (contactAns.choice === 'A' || contactAns.choice === 'B')) {
    const expectedVariant = contactAns.choice === 'A' ? 'basic' : 'detailed';
    if (!contactBlocks.some((b) => b.variant === expectedVariant)) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.contactForm,
        kind: 'missing_block',
        expected: `contactForm (${expectedVariant})`,
        actual:
          contactBlocks.length > 0
            ? contactBlocks.map((b) => `contactForm (${b.variant})`).join(', ')
            : 'none',
      });
    }
  } else if (!contactAns) {
    const socket = doc.sockets.find((s) => s.topicId === STUDIO_TOPIC_IDS.contactForm);
    if (socket) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.contactForm,
        kind: 'unfilled_socket',
        expected: 'Answer contact form question or fill socket',
        actual: socket.label,
      });
    }
  }

  // 4. Blog
  const blogAns = answerMap.get(STUDIO_TOPIC_IDS.blog);
  const blogBlocks = blocks.filter((b) => b.type === 'blogList');
  if (blogAns) {
    if (blogAns.choice === 'A') {
      if (blogBlocks.length > 0) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.blog,
          kind: 'extra_block',
          expected: 'no blogList',
          actual: `${blogBlocks.length} blogList block(s)`,
        });
      }
    } else if (blogAns.choice === 'B' || blogAns.choice === 'C') {
      const expectedVariant = blogAns.choice === 'B' ? 'cards' : 'list';
      const expectedCount = blogAns.choice === 'B' ? 3 : 4;
      const matchingVariant = blogBlocks.filter((b) => b.variant === expectedVariant);
      if (matchingVariant.length === 0) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.blog,
          kind: 'missing_block',
          expected: `blogList (${expectedVariant}, ${expectedCount})`,
          actual:
            blogBlocks.length > 0
              ? blogBlocks.map((b) => `blogList (${b.variant}, ${b.props.count})`).join(', ')
              : 'none',
        });
      } else if (!matchingVariant.some((b) => b.props.count === expectedCount)) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.blog,
          kind: 'count_differs',
          expected: `${expectedCount} posts`,
          actual: matchingVariant.map((b) => `${b.props.count} posts`).join(', '),
        });
      }
    }
  } else {
    const socket = doc.sockets.find((s) => s.topicId === STUDIO_TOPIC_IDS.blog);
    if (socket) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.blog,
        kind: 'unfilled_socket',
        expected: 'Answer blog question or fill socket',
        actual: socket.label,
      });
    }
  }

  // 5. Shop
  const shopAns = answerMap.get(STUDIO_TOPIC_IDS.shop);
  const shopBlocks = blocks.filter((b) => b.type === 'shopGrid');
  if (shopAns) {
    if (shopAns.choice === 'A') {
      if (shopBlocks.length > 0) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.shop,
          kind: 'extra_block',
          expected: 'no shopGrid',
          actual: `${shopBlocks.length} shopGrid block(s)`,
        });
      }
    } else if (shopAns.choice === 'B' || shopAns.choice === 'C') {
      const expectedLabel = shopAns.choice === 'B' ? 'Request quote' : 'Add to cart';
      if (!shopBlocks.some((b) => b.variant === 'grid3')) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.shop,
          kind: 'missing_block',
          expected: `shopGrid (grid3, "${expectedLabel}")`,
          actual:
            shopBlocks.length > 0
              ? shopBlocks.map((b) => `shopGrid (${b.variant})`).join(', ')
              : 'none',
        });
      }
    }
  } else {
    const socket = doc.sockets.find((s) => s.topicId === STUDIO_TOPIC_IDS.shop);
    if (socket) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.shop,
        kind: 'unfilled_socket',
        expected: 'Answer shop question or fill socket',
        actual: socket.label,
      });
    }
  }

  // 6. User accounts
  const accountBlocks = blocks.filter(
    (b) => b.type === 'loginForm' || b.type === 'registerForm',
  );
  if (accountsAns) {
    if (accountsAns.choice === 'A') {
      if (accountBlocks.length > 0) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.userAccounts,
          kind: 'extra_block',
          expected: 'no loginForm or registerForm',
          actual: `${accountBlocks.length} account form(s)`,
        });
      }
    } else if (accountsAns.choice === 'B') {
      const hasLogin = blocks.some((b) => b.type === 'loginForm');
      const hasRegister = blocks.some((b) => b.type === 'registerForm');
      if (!hasLogin || !hasRegister) {
        mismatches.push({
          topicId: STUDIO_TOPIC_IDS.userAccounts,
          kind: 'missing_block',
          expected: 'loginForm and registerForm',
          actual: [hasLogin ? 'loginForm' : null, hasRegister ? 'registerForm' : null]
            .filter(Boolean)
            .join(', ') || 'none',
        });
      }
    }
  } else {
    const socket = doc.sockets.find((s) => s.topicId === STUDIO_TOPIC_IDS.userAccounts);
    if (socket) {
      mismatches.push({
        topicId: STUDIO_TOPIC_IDS.userAccounts,
        kind: 'unfilled_socket',
        expected: 'Answer accounts question or fill socket',
        actual: socket.label,
      });
    }
  }

  return mismatches;
}
