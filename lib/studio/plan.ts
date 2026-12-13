import type { Analysis, Answer, Quote } from '@/lib/schemas';
import { BLOCK_CATALOG } from './blocks';
import type { SchemeId } from './color';
import type { LookId } from './looks';
import { STUDIO_LOOKS } from './looks';
import type {
  BusinessTypeId,
  MoodId,
  Understanding,
} from './understand';
import { COLOUR_WORDS } from './understand';

export type PlanLevel = 'starter' | 'explicit' | 'answered' | 'suggested';
export type PageNameSource = 'answer' | 'extracted' | 'suggested' | 'template';

export interface PlannedBlock {
  sectionKey: string;
  variant?: string;
  props?: Record<string, unknown>;
  level: PlanLevel;
  reason: string;
  quote?: Quote;
}

export interface PagePlan {
  name: string;
  nameSource: PageNameSource;
  blocks: PlannedBlock[];
}

export interface PlanNote {
  kind: 'excluded' | 'not_added' | 'info';
  text: string;
}

export interface PaletteSuggestion {
  main: string;
  scheme: SchemeId;
  reason: string;
  quote?: Quote;
}

export interface LayoutPlan {
  type: BusinessTypeId;
  typeLabel: string;
  typeReason: string;
  typeQuote?: Quote;
  pages: PagePlan[];
  suggestions: PlannedBlock[];
  notes: PlanNote[];
  palette: PaletteSuggestion;
  look: LookId;
  lookReason: string;
  lookQuote?: Quote;
  photoCategory: string | null;
}

interface TypeSectionSpec {
  page: string;
  sectionKey: string;
  variant?: string;
  suggested: boolean;
  onlyIfWord?: string;
}

interface BusinessTypePlanSpec {
  label: string;
  pages: readonly string[];
  sections: readonly TypeSectionSpec[];
  photos: string | null;
  look: LookId;
}

export const BUSINESS_TYPE_PLANS: Record<BusinessTypeId, BusinessTypePlanSpec> = {
  cafe_restaurant: {
    label: 'Cafe or restaurant',
    pages: ['Home', 'Menu', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', variant: 'highlights', suggested: true },
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'Menu', sectionKey: 'menuList', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
      { page: 'Contact', sectionKey: 'openingHours', suggested: true },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
    ],
    photos: 'cafe',
    look: 'warmFriendly',
  },
  bakery_dessert: {
    label: 'Bakery or dessert shop',
    pages: ['Home', 'Menu', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'Menu', sectionKey: 'menuList', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
      { page: 'Contact', sectionKey: 'openingHours', suggested: true },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
    ],
    photos: 'bakery',
    look: 'warmFriendly',
  },
  retail_shop: {
    label: 'Online shop',
    pages: ['Home', 'Shop', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', variant: 'highlights', suggested: true },
      { page: 'Shop', sectionKey: 'shopGrid', suggested: false },
      { page: 'About', sectionKey: 'aboutBio', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'retail',
    look: 'cleanMinimal',
  },
  portfolio_creative: {
    label: 'Portfolio or creative work',
    pages: ['Home', 'Work', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'Work', sectionKey: 'gallery', suggested: false },
      { page: 'About', sectionKey: 'aboutBio', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'portfolio',
    look: 'cleanMinimal',
  },
  agency_consulting: {
    label: 'Agency or consulting',
    pages: ['Home', 'Services', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', variant: 'services', suggested: true },
      { page: 'Home', sectionKey: 'testimonials', suggested: true },
      { page: 'Services', sectionKey: 'cardGrid', variant: 'services', suggested: false },
      { page: 'About', sectionKey: 'aboutBio', suggested: false },
      { page: 'About', sectionKey: 'team', suggested: true, onlyIfWord: 'team' },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'office',
    look: 'calmProfessional',
  },
  professional_services: {
    label: 'Professional services',
    pages: ['Home', 'Services', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', variant: 'services', suggested: true },
      { page: 'Home', sectionKey: 'faq', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
    ],
    photos: 'office',
    look: 'calmProfessional',
  },
  health_clinic: {
    label: 'Health clinic',
    pages: ['Home', 'Services', 'Team', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', variant: 'services', suggested: true },
      { page: 'Home', sectionKey: 'openingHours', suggested: true },
      { page: 'Team', sectionKey: 'team', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
      { page: 'Contact', sectionKey: 'bookingForm', suggested: true },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
    ],
    photos: 'clinic',
    look: 'calmProfessional',
  },
  fitness_wellness: {
    label: 'Fitness or wellness',
    pages: ['Home', 'Classes', 'Pricing', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'Classes', sectionKey: 'cardGrid', suggested: true },
      { page: 'Pricing', sectionKey: 'pricingTable', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
      { page: 'Contact', sectionKey: 'openingHours', suggested: true },
    ],
    photos: 'fitness',
    look: 'boldExpressive',
  },
  beauty_salon: {
    label: 'Salon or spa',
    pages: ['Home', 'Services', 'Gallery', 'Contact'],
    sections: [
      { page: 'Services', sectionKey: 'menuList', variant: 'priceList', suggested: true },
      { page: 'Gallery', sectionKey: 'gallery', suggested: true },
      { page: 'Contact', sectionKey: 'bookingForm', suggested: true },
      { page: 'Contact', sectionKey: 'openingHours', suggested: true },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
    ],
    photos: 'salon',
    look: 'warmFriendly',
  },
  education_coaching: {
    label: 'Education or coaching',
    pages: ['Home', 'Courses', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'testimonials', suggested: true },
      { page: 'Courses', sectionKey: 'cardGrid', suggested: true },
      { page: 'Courses', sectionKey: 'pricingTable', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: false },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'classroom',
    look: 'calmProfessional',
  },
  nonprofit_community: {
    label: 'Nonprofit or community',
    pages: ['Home', 'About', 'Get involved', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'stats', suggested: true },
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: false },
      { page: 'Get involved', sectionKey: 'ctaBanner', suggested: true },
      { page: 'Get involved', sectionKey: 'newsletter', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'community',
    look: 'warmFriendly',
  },
  events_wedding: {
    label: 'Events or weddings',
    pages: ['Home', 'Services', 'Gallery', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'Home', sectionKey: 'testimonials', suggested: true },
      { page: 'Services', sectionKey: 'cardGrid', suggested: true },
      { page: 'Gallery', sectionKey: 'gallery', suggested: true },
      { page: 'Contact', sectionKey: 'bookingForm', variant: 'enquiry', suggested: true },
      { page: 'Contact', sectionKey: 'faq', suggested: true },
    ],
    photos: 'wedding',
    look: 'warmFriendly',
  },
  real_estate: {
    label: 'Real estate',
    pages: ['Home', 'Listings', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', variant: 'withPrice', suggested: true },
      { page: 'Listings', sectionKey: 'gallery', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: false },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
    ],
    photos: 'realestate',
    look: 'calmProfessional',
  },
  tech_startup: {
    label: 'Tech or software',
    pages: ['Home', 'Features', 'Pricing', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'features', suggested: true },
      { page: 'Home', sectionKey: 'logoStrip', suggested: true },
      { page: 'Pricing', sectionKey: 'pricingTable', suggested: true },
      { page: 'Pricing', sectionKey: 'faq', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'tech',
    look: 'boldExpressive',
  },
  hospitality_travel: {
    label: 'Hospitality or travel',
    pages: ['Home', 'Rooms', 'Gallery', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'gallery', suggested: true },
      { page: 'Rooms', sectionKey: 'cardGrid', variant: 'withPrice', suggested: true },
      { page: 'Gallery', sectionKey: 'gallery', suggested: true },
      { page: 'Contact', sectionKey: 'bookingForm', suggested: true },
      { page: 'Contact', sectionKey: 'mapLocation', suggested: true },
      { page: 'Contact', sectionKey: 'testimonials', suggested: true },
    ],
    photos: 'hotel',
    look: 'warmFriendly',
  },
  home_services_trades: {
    label: 'Home services or trades',
    pages: ['Home', 'Services', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'cardGrid', suggested: true },
      { page: 'Home', sectionKey: 'testimonials', suggested: true },
      { page: 'Services', sectionKey: 'gallery', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: false },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'trades',
    look: 'calmProfessional',
  },
  personal_blog: {
    label: 'Personal blog',
    pages: ['Home', 'Blog', 'About', 'Contact'],
    sections: [
      { page: 'Home', sectionKey: 'newsletter', suggested: true },
      { page: 'Blog', sectionKey: 'blogList', suggested: true },
      { page: 'About', sectionKey: 'aboutBio', suggested: false },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: 'blog',
    look: 'cleanMinimal',
  },
  other: {
    label: 'General website',
    pages: ['Home', 'About', 'Contact'],
    sections: [
      { page: 'About', sectionKey: 'aboutBio', suggested: true },
      { page: 'Contact', sectionKey: 'contactForm', suggested: false },
    ],
    photos: null,
    look: 'cleanMinimal',
  },
};

export const NEVER_SUGGEST_ALWAYS = new Set<string>([
  'shopGrid',
  'productDetail',
  'cart',
  'checkoutForm',
  'orderConfirmation',
  'loginForm',
  'registerForm',
]);

const BLOG_ALLOWED_TYPES = new Set<BusinessTypeId>(['personal_blog']);
const PRICING_ALLOWED_TYPES = new Set<BusinessTypeId>([
  'fitness_wellness',
  'education_coaching',
  'tech_startup',
]);
const BOOKING_ALLOWED_TYPES = new Set<BusinessTypeId>([
  'cafe_restaurant',
  'health_clinic',
  'beauty_salon',
  'hospitality_travel',
  'fitness_wellness',
  'events_wedding',
]);

export function canSuggestSection(
  sectionKey: string,
  businessType: BusinessTypeId,
  excludedKeys: ReadonlySet<string>,
): boolean {
  if (excludedKeys.has(sectionKey)) return false;
  if (NEVER_SUGGEST_ALWAYS.has(sectionKey)) return false;
  if (sectionKey === 'blogList' && !BLOG_ALLOWED_TYPES.has(businessType)) {
    return false;
  }
  if (sectionKey === 'pricingTable' && !PRICING_ALLOWED_TYPES.has(businessType)) {
    return false;
  }
  if (sectionKey === 'bookingForm' && !BOOKING_ALLOWED_TYPES.has(businessType)) {
    return false;
  }
  return true;
}

export const REGISTERED_BLOCK_KEYS = new Set<string>(
  BLOCK_CATALOG.map((b) => b.type),
);

export const ALL_SPEC_SECTION_KEYS: readonly string[] = Array.from(
  new Set([
    ...Object.values(BUSINESS_TYPE_PLANS).flatMap((p) =>
      p.sections.map((s) => s.sectionKey),
    ),
    ...NEVER_SUGGEST_ALWAYS,
    'blogList',
    'pricingTable',
    'bookingForm',
    'textSection',
    'steps',
    'videoSection',
    'announcementBar',
  ]),
);

const MOOD_TO_LOOK: Record<MoodId, { look: LookId; scheme?: SchemeId }> = {
  cosy: { look: 'warmFriendly' },
  clean: { look: 'cleanMinimal' },
  bold: { look: 'boldExpressive' },
  elegant: { look: 'warmFriendly' },
  calm: { look: 'calmProfessional' },
  playful: { look: 'boldExpressive' },
  natural: { look: 'warmFriendly' },
  dark: { look: 'calmProfessional', scheme: 'dark' },
};

const EXPLICIT_FIXED_PAGES: Record<string, string> = {
  shopGrid: 'Shop',
  cart: 'Cart',
  checkoutForm: 'Checkout',
  orderConfirmation: 'Order confirmed',
  loginForm: 'Sign in',
  registerForm: 'Sign up',
  blogList: 'Blog',
  menuList: 'Menu',
  aboutBio: 'About',
  contactForm: 'Contact',
  bookingForm: 'Contact',
  openingHours: 'Contact',
  mapLocation: 'Contact',
  pricingTable: 'Pricing',
  team: 'Team',
};

export interface PlanOptions {
  requestText?: string;
  registeredKeys?: ReadonlySet<string>;
}

function isKeyRegistered(
  key: string,
  registeredKeys: ReadonlySet<string>,
): boolean {
  if (registeredKeys.has(key)) return true;
  if (process.env.NODE_ENV === 'development') {
    console.warn(`[studio/plan] Skipping unregistered sectionKey: ${key}`);
  }
  return false;
}

export function planLayout(
  understanding: Understanding,
  _analysis: Analysis | null,
  answers: Answer[],
  options: PlanOptions = {},
): LayoutPlan {
  const registeredKeys = options.registeredKeys ?? REGISTERED_BLOCK_KEYS;
  const spec = BUSINESS_TYPE_PLANS[understanding.businessType.id];
  const excludedKeys = new Set(understanding.excluded.map((e) => e.sectionKey));
  const confirmedMap = new Map(
    answers
      .filter((a) => a.status === 'confirmed' && a.value.trim().length > 0)
      .map((a) => [a.topicId, a]),
  );

  const typeReason =
    understanding.businessType.source === 'client'
      ? `You selected ${spec.label}.`
      : understanding.businessType.source === 'ai'
        ? 'Guessed by AI from your request. Please check.'
        : understanding.businessType.quote
          ? `Because you wrote “${understanding.businessType.quote.text}”.`
          : 'No specific business type mentioned yet.';

  // 1. Determine base pages (C.4)
  const pagesAns = confirmedMap.get('pages');
  let maxTemplatePages = 5;
  if (pagesAns?.choice === 'A') maxTemplatePages = 1;
  else if (pagesAns?.choice === 'B') maxTemplatePages = 5;
  else if (pagesAns?.choice === 'C') maxTemplatePages = 12;

  const pageMap = new Map<string, PagePlan>();
  const ensurePage = (name: string, nameSource: PageNameSource): PagePlan => {
    const existing = pageMap.get(name);
    if (existing) return existing;
    if (pageMap.size >= 12) {
      return Array.from(pageMap.values())[pageMap.size - 1];
    }
    const created: PagePlan = { name, nameSource, blocks: [] };
    pageMap.set(name, created);
    return created;
  };

  for (const pageName of spec.pages.slice(0, maxTemplatePages)) {
    ensurePage(pageName, pagesAns ? 'answer' : 'suggested');
  }

  const addSectionToPage = (pageName: string, block: PlannedBlock): boolean => {
    if (!isKeyRegistered(block.sectionKey, registeredKeys)) return false;
    const page = ensurePage(pageName, 'suggested');
    // Cap: at most 3 planner-added sections (excluding starters) per page (C.3)
    const nonStarterCount = page.blocks.filter((b) => b.level !== 'starter').length;
    if (nonStarterCount >= 3) return false;
    if (page.blocks.some((b) => b.sectionKey === block.sectionKey)) return false;
    page.blocks.push(block);
    return true;
  };

  // 2. Explicit sections (B.7)
  for (const exp of understanding.explicitSections) {
    if (excludedKeys.has(exp.sectionKey)) continue;
    const targetFromSpec = spec.sections.find(
      (s) => s.sectionKey === exp.sectionKey,
    )?.page;
    const targetPage =
      EXPLICIT_FIXED_PAGES[exp.sectionKey] ??
      targetFromSpec ??
      (spec.pages.includes('About') ? 'About' : spec.pages[0]);

    addSectionToPage(targetPage, {
      sectionKey: exp.sectionKey,
      variant: exp.variantHint,
      level: 'explicit',
      reason: `Because you wrote “${exp.quote.text}”.`,
      quote: exp.quote,
    });
  }

  // 3. Answered rules (Spec 1 section 7)
  const contactAns = confirmedMap.get('contact_form');
  if (contactAns && !excludedKeys.has('contactForm')) {
    const target = pageMap.has('Contact') ? 'Contact' : Array.from(pageMap.keys()).pop() ?? 'Home';
    addSectionToPage(target, {
      sectionKey: 'contactForm',
      variant: contactAns.choice === 'B' ? 'detailed' : 'basic',
      level: 'answered',
      reason: 'From your Contact form answer.',
    });
  }

  const blogAns = confirmedMap.get('blog');
  if (blogAns && (blogAns.choice === 'A' || blogAns.choice === 'B') && !excludedKeys.has('blogList')) {
    addSectionToPage('Blog', {
      sectionKey: 'blogList',
      level: 'answered',
      reason: 'From your Blog answer.',
    });
  }

  const shopAns = confirmedMap.get('payments_shop');
  if (shopAns && (shopAns.choice === 'A' || shopAns.choice === 'B') && !excludedKeys.has('shopGrid')) {
    addSectionToPage('Shop', {
      sectionKey: 'shopGrid',
      level: 'answered',
      reason: 'From your Shop & payments answer.',
    });
  }

  const accountsAns = confirmedMap.get('userAccounts');
  if (accountsAns && (accountsAns.choice === 'A' || accountsAns.choice === 'B')) {
    if (!excludedKeys.has('loginForm')) {
      addSectionToPage('Sign in', {
        sectionKey: 'loginForm',
        level: 'answered',
        reason: 'From your User accounts answer.',
      });
    }
    if (accountsAns.choice === 'B' && !excludedKeys.has('registerForm')) {
      addSectionToPage('Sign up', {
        sectionKey: 'registerForm',
        level: 'answered',
        reason: 'From your User accounts answer.',
      });
    }
  }

  // 4. Business-type table sections (C.5, C.3 caps)
  const suggestions: PlannedBlock[] = [];
  const lowerReq = (options.requestText ?? '').toLowerCase();

  for (const row of spec.sections) {
    if (excludedKeys.has(row.sectionKey)) continue;
    if (row.onlyIfWord && !lowerReq.includes(row.onlyIfWord)) continue;

    if (row.suggested) {
      if (suggestions.length >= 6) continue;
      if (!canSuggestSection(row.sectionKey, understanding.businessType.id, excludedKeys)) {
        continue;
      }
      const planned: PlannedBlock = {
        sectionKey: row.sectionKey,
        variant: row.variant,
        level: 'suggested',
        reason: understanding.businessType.quote
          ? `Because you wrote “${understanding.businessType.quote.text}”.`
          : `Because this looks like a ${spec.label.toLowerCase()}.`,
        quote: understanding.businessType.quote,
      };
      const targetPage = pageMap.has(row.page)
        ? row.page
        : Array.from(pageMap.keys())[0] ?? 'Home';
      if (addSectionToPage(targetPage, planned)) {
        suggestions.push(planned);
      }
    } else {
      const targetPage = pageMap.has(row.page)
        ? row.page
        : Array.from(pageMap.keys())[0] ?? 'Home';
      addSectionToPage(targetPage, {
        sectionKey: row.sectionKey,
        variant: row.variant,
        level: 'explicit',
        reason: understanding.businessType.quote
          ? `Because you wrote “${understanding.businessType.quote.text}”.`
          : `Standard section for ${spec.label.toLowerCase()}.`,
        quote: understanding.businessType.quote,
      });
    }
  }

  // 5. Look & Palette (C.6)
  let look: LookId = spec.look;
  let scheme: SchemeId = 'light';
  let lookReason = understanding.businessType.quote
    ? `Because this looks like a ${spec.label.toLowerCase()}.`
    : 'Clean neutral starting look.';
  let lookQuote: Quote | undefined = understanding.businessType.quote;

  const firstMood = understanding.moods[0];
  if (firstMood) {
    const mapped = MOOD_TO_LOOK[firstMood.id];
    look = mapped.look;
    if (mapped.scheme) scheme = mapped.scheme;
    lookReason = `Because you wrote “${firstMood.quote.text}”.`;
    lookQuote = firstMood.quote;
  }

  const lookPreset = STUDIO_LOOKS.find((l) => l.id === look) ?? STUDIO_LOOKS[0];
  let mainColour = lookPreset.tokens.colors.primary;
  let paletteReason = lookReason;
  let paletteQuote: Quote | undefined = lookQuote;

  const firstExplicitColour = understanding.explicitColours[0];
  if (firstExplicitColour) {
    mainColour = firstExplicitColour.hex;
    paletteReason = `Because you wrote “${firstExplicitColour.quote.text}”.`;
    paletteQuote = firstExplicitColour.quote;
  } else {
    // Ensure we never pick an excluded colour word's hex
    const excludedHexes = new Set(
      understanding.excludedColours.map((c) => COLOUR_WORDS[c.id]),
    );
    if (excludedHexes.has(mainColour)) {
      mainColour = '#1F4D3A';
    }
  }

  // 6. Notes (C.7 Left out)
  const notes: PlanNote[] = [];
  for (const ex of understanding.excluded) {
    notes.push({
      kind: 'excluded',
      text: `You said no ${ex.label}, so none was added.`,
    });
  }

  const allPresentKeys = new Set(
    Array.from(pageMap.values()).flatMap((p) => p.blocks.map((b) => b.sectionKey)),
  );
  const notAddedItems: string[] = [];
  if (!allPresentKeys.has('shopGrid')) notAddedItems.push('shop');
  if (!allPresentKeys.has('blogList')) notAddedItems.push('blog');
  if (!allPresentKeys.has('loginForm') && !allPresentKeys.has('registerForm')) {
    notAddedItems.push('sign-in');
  }
  if (!allPresentKeys.has('checkoutForm')) notAddedItems.push('payments');

  if (notAddedItems.length > 0) {
    const listText =
      notAddedItems.length === 1
        ? notAddedItems[0]
        : `${notAddedItems.slice(0, -1).join(', ')} and ${notAddedItems[notAddedItems.length - 1]}`;
    notes.push({
      kind: 'not_added',
      text: `Not added: ${listText}. Add them from the + button if you need them.`,
    });
  }

  return {
    type: understanding.businessType.id,
    typeLabel: spec.label,
    typeReason,
    typeQuote: understanding.businessType.quote,
    pages: Array.from(pageMap.values()),
    suggestions,
    notes,
    palette: {
      main: mainColour,
      scheme,
      reason: paletteReason,
      quote: paletteQuote,
    },
    look,
    lookReason,
    lookQuote,
    photoCategory: spec.photos,
  };
}
