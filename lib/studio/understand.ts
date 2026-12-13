import type { Analysis, Answer, Quote } from '@/lib/schemas';

export const BUSINESS_TYPE_IDS = [
  'cafe_restaurant',
  'bakery_dessert',
  'retail_shop',
  'portfolio_creative',
  'agency_consulting',
  'professional_services',
  'health_clinic',
  'fitness_wellness',
  'beauty_salon',
  'education_coaching',
  'nonprofit_community',
  'events_wedding',
  'real_estate',
  'tech_startup',
  'hospitality_travel',
  'home_services_trades',
  'personal_blog',
  'other',
] as const;

export type BusinessTypeId = (typeof BUSINESS_TYPE_IDS)[number];

export const MOOD_IDS = [
  'cosy',
  'clean',
  'bold',
  'elegant',
  'calm',
  'playful',
  'natural',
  'dark',
] as const;

export type MoodId = (typeof MOOD_IDS)[number];

export type Confidence = 'high' | 'medium' | 'low';

export interface Understanding {
  businessType: {
    id: BusinessTypeId;
    confidence: Confidence;
    quote?: Quote;
    source: 'request' | 'ai' | 'client' | 'default';
    likelyTypes?: BusinessTypeId[];
  };
  moods: Array<{ id: MoodId; quote: Quote }>;
  explicitColours: Array<{ id: string; hex: string; quote: Quote }>;
  excludedColours: Array<{ id: string; quote: Quote }>;
  explicitSections: Array<{
    sectionKey: string;
    variantHint?: string;
    quote: Quote;
  }>;
  excluded: Array<{ sectionKey: string; label: string; quote: Quote }>;
}

export const BUSINESS_TYPE_KEYWORDS: Record<
  Exclude<BusinessTypeId, 'other'>,
  readonly string[]
> = {
  cafe_restaurant: [
    'coffee shop',
    'food truck',
    'restaurant',
    'catering',
    'eatery',
    'bistro',
    'coffee',
    'diner',
    'cafe',
    'bar',
    'pub',
  ],
  bakery_dessert: [
    'ice cream',
    'patisserie',
    'chocolate',
    'bakery',
    'pastry',
    'dessert',
    'cakes',
    'cake',
    'bake',
  ],
  retail_shop: [
    'online store',
    'e-commerce',
    'ecommerce',
    'jewellery',
    'boutique',
    'products',
    'clothing',
    'selling',
    'merch',
    'store',
    'shop',
    'sell',
  ],
  portfolio_creative: [
    'photographer',
    'photography',
    'illustrator',
    'videographer',
    'filmmaker',
    'portfolio',
    'designer',
    'musician',
    'artist',
    'writer',
  ],
  agency_consulting: [
    'branding studio',
    'consulting',
    'consultant',
    'marketing',
    'agency',
    'studio',
  ],
  professional_services: [
    'accountant',
    'accounting',
    'insurance',
    'architect',
    'advocate',
    'engineer',
    'finance',
    'lawyer',
    'law',
  ],
  health_clinic: [
    'therapist',
    'pharmacy',
    'hospital',
    'therapy',
    'dentist',
    'medical',
    'clinic',
    'doctor',
    'dental',
    'physio',
  ],
  fitness_wellness: [
    'personal training',
    'meditation',
    'crossfit',
    'fitness',
    'pilates',
    'trainer',
    'yoga',
    'gym',
  ],
  beauty_salon: ['makeup', 'beauty', 'barber', 'salon', 'nails', 'hair', 'spa'],
  education_coaching: [
    'coaching',
    'workshop',
    'academy',
    'training',
    'tuition',
    'classes',
    'courses',
    'course',
    'school',
    'tutor',
  ],
  nonprofit_community: [
    'nonprofit',
    'foundation',
    'volunteer',
    'community',
    'donation',
    'charity',
    'donate',
    'ngo',
  ],
  events_wedding: [
    'decorator',
    'wedding',
    'planner',
    'events',
    'event',
    'party',
    'venue',
  ],
  real_estate: [
    'real estate',
    'apartments',
    'properties',
    'apartment',
    'property',
    'rentals',
    'realtor',
    'rental',
    'broker',
  ],
  tech_startup: [
    'dashboard',
    'software',
    'platform',
    'startup',
    'saas',
    'app',
    'api',
  ],
  hospitality_travel: [
    'guesthouse',
    'homestay',
    'hospitality',
    'resort',
    'travel',
    'hostel',
    'hotel',
    'tours',
    'tour',
    'trip',
  ],
  home_services_trades: [
    'construction',
    'renovation',
    'remodeling',
    'landscaping',
    'electrician',
    'contractor',
    'carpenter',
    'handyman',
    'cleaning',
    'builder',
    'roofing',
    'plumber',
    'cleaner',
    'painter',
    'repair',
  ],
  personal_blog: ['personal site', 'newsletter', 'journal', 'blog'],
};

const AMBIGUOUS_KEYWORDS = new Set<string>([
  'studio',
  'bar',
  'app',
  'event',
  'events',
  'hair',
  'training',
  'platform',
  'community',
  'tour',
  'tours',
  'shop',
  'store',
  'sell',
  'products',
  'writer',
  'designer',
]);

export const MOOD_KEYWORDS: Record<MoodId, readonly string[]> = {
  cosy: ['cosy', 'cozy', 'warm', 'homely', 'friendly', 'welcoming'],
  clean: ['clean', 'minimal', 'minimalist', 'simple', 'neat'],
  bold: ['bold', 'energetic', 'vibrant', 'loud', 'striking', 'dynamic'],
  elegant: [
    'elegant',
    'luxury',
    'luxurious',
    'premium',
    'classy',
    'sophisticated',
    'upscale',
  ],
  calm: [
    'calm',
    'professional',
    'trustworthy',
    'reliable',
    'corporate',
    'serious',
  ],
  playful: ['playful', 'fun', 'colourful', 'colorful', 'cheerful', 'kids'],
  natural: [
    'natural',
    'organic',
    'eco',
    'green',
    'sustainable',
    'earthy',
    'fresh',
  ],
  dark: ['dark', 'techy', 'futuristic', 'sleek', 'night'],
};

export const COLOUR_WORDS: Record<string, string> = {
  red: '#C62828',
  orange: '#E65100',
  yellow: '#F9A825',
  green: '#2E7D32',
  teal: '#00796B',
  blue: '#1565C0',
  navy: '#0D2B5C',
  purple: '#6A1B9A',
  pink: '#C2185B',
  brown: '#6D4C41',
  black: '#111111',
  gold: '#B8860B',
};

interface ExplicitRule {
  phrases: readonly string[];
  sections: ReadonlyArray<{ sectionKey: string; variantHint?: string }>;
  label: string;
}

const EXPLICIT_SECTION_RULES: readonly ExplicitRule[] = [
  {
    phrases: [
      'online store',
      'online shop',
      'webshop',
      'e-commerce',
      'ecommerce',
      'sell online',
      'selling online',
      'shopping cart',
      'catalogue',
      'catalog',
    ],
    sections: [{ sectionKey: 'shopGrid' }],
    label: 'shop',
  },
  {
    phrases: [
      'pay online',
      'pay by card',
      'buy online',
      'checkout',
      'payments',
      'payment',
    ],
    sections: [
      { sectionKey: 'cart' },
      { sectionKey: 'checkoutForm' },
      { sectionKey: 'orderConfirmation' },
    ],
    label: 'payments',
  },
  {
    phrases: ['cart', 'basket'],
    sections: [{ sectionKey: 'cart' }],
    label: 'cart',
  },
  {
    phrases: [
      'member login',
      'members area',
      'log in',
      'sign in',
      'sign up',
      'login',
    ],
    sections: [{ sectionKey: 'loginForm' }, { sectionKey: 'registerForm' }],
    label: 'sign-in',
  },
  {
    phrases: ['frequently asked questions', 'faqs', 'faq'],
    sections: [{ sectionKey: 'faq' }],
    label: 'FAQ',
  },
  {
    phrases: ['price list', 'packages', 'pricing', 'prices'],
    sections: [{ sectionKey: 'pricingTable' }],
    label: 'pricing',
  },
  {
    phrases: [
      'book online',
      'reservations',
      'reservation',
      'appointments',
      'appointment',
      'bookings',
      'booking',
      'reserve',
    ],
    sections: [{ sectionKey: 'bookingForm' }],
    label: 'booking',
  },
  {
    phrases: ['opening hours', 'timings', 'hours'],
    sections: [{ sectionKey: 'openingHours' }],
    label: 'opening hours',
  },
  {
    phrases: ['directions', 'find us', 'location', 'map'],
    sections: [{ sectionKey: 'mapLocation' }],
    label: 'map',
  },
  {
    phrases: ['menu'],
    sections: [{ sectionKey: 'menuList' }],
    label: 'menu',
  },
  {
    phrases: ['my work', 'our work', 'past work', 'portfolio', 'pictures', 'gallery', 'photos'],
    sections: [{ sectionKey: 'gallery' }],
    label: 'gallery',
  },
  {
    phrases: ['testimonials', 'testimonial', 'reviews'],
    sections: [{ sectionKey: 'testimonials' }],
    label: 'testimonials',
  },
  {
    phrases: ['our people', 'doctors', 'staff', 'team'],
    sections: [{ sectionKey: 'team' }],
    label: 'team',
  },
  {
    phrases: ['about page', 'about us', 'our story', 'my story'],
    sections: [{ sectionKey: 'aboutBio' }],
    label: 'about',
  },
  {
    phrases: ['news section', 'articles', 'blog'],
    sections: [{ sectionKey: 'blogList' }],
    label: 'blog',
  },
  {
    phrases: ['newsletter', 'subscribe'],
    sections: [{ sectionKey: 'newsletter' }],
    label: 'newsletter',
  },
  {
    phrases: ['get in touch', 'enquiries', 'enquiry', 'contact'],
    sections: [{ sectionKey: 'contactForm' }],
    label: 'contact form',
  },
  {
    phrases: ['videos', 'video'],
    sections: [{ sectionKey: 'videoSection' }],
    label: 'video',
  },
  {
    phrases: ['services'],
    sections: [{ sectionKey: 'cardGrid', variantHint: 'services' }],
    label: 'services',
  },
  {
    phrases: ['statistics', 'stats'],
    sections: [{ sectionKey: 'stats' }],
    label: 'stats',
  },
  {
    phrases: ['client logos', 'trusted by', 'logos'],
    sections: [{ sectionKey: 'logoStrip' }],
    label: 'logos',
  },
  {
    phrases: ['how it works', 'our process'],
    sections: [{ sectionKey: 'steps' }],
    label: 'steps',
  },
];

const NEGATION_PREFIX_RE =
  /(?:^|[\s,.;:!?])(?:no|not|without|don't need|do not need|dont need|no need for|skip|avoid)(?:\s+\S+){0,3}\s*$/i;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function makePhraseRegex(phrase: string, allowPlural: boolean): RegExp {
  const suffix = allowPlural && !phrase.endsWith('s') ? '(?:s|es)?' : '';
  return new RegExp(`\\b${escapeRegExp(phrase)}${suffix}\\b`, 'gi');
}

function isNegatedAt(text: string, startIndex: number): boolean {
  const windowStart = Math.max(0, startIndex - 64);
  const before = text.slice(windowStart, startIndex);
  // Stop at sentence/clause boundaries if any
  const lastBreak = Math.max(
    before.lastIndexOf('.'),
    before.lastIndexOf('!'),
    before.lastIndexOf('?'),
    before.lastIndexOf(';'),
    before.lastIndexOf(','),
  );
  const clause = lastBreak >= 0 ? before.slice(lastBreak + 1) : before;
  return NEGATION_PREFIX_RE.test(clause);
}

function findFirstNonNegated(
  text: string,
  phrase: string,
  allowPlural: boolean,
): Quote | null {
  const re = makePhraseRegex(phrase, allowPlural);
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (!isNegatedAt(text, m.index)) {
      return {
        text: m[0],
        start: m.index,
        end: m.index + m[0].length,
      };
    }
  }
  return null;
}

function findNegatedMatches(
  text: string,
  phrase: string,
  allowPlural: boolean,
): Quote[] {
  const re = makePhraseRegex(phrase, allowPlural);
  const hits: Quote[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (isNegatedAt(text, m.index)) {
      hits.push({
        text: m[0],
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }
  return hits;
}

function maskMultiWordKeywords(text: string): string {
  const multiWord: string[] = [];
  for (const list of Object.values(BUSINESS_TYPE_KEYWORDS)) {
    for (const kw of list) {
      if (kw.includes(' ')) multiWord.push(kw);
    }
  }
  for (const list of Object.values(MOOD_KEYWORDS)) {
    for (const kw of list) {
      if (kw.includes(' ')) multiWord.push(kw);
    }
  }
  let masked = text;
  for (const phrase of multiWord) {
    const re = makePhraseRegex(phrase, true);
    masked = masked.replace(re, (match) => ' '.repeat(match.length));
  }
  return masked;
}

const TOPIC_TO_EXCLUSION: Record<string, { sectionKey: string; label: string }> = {
  blog: { sectionKey: 'blogList', label: 'blog' },
  payments_shop: { sectionKey: 'shopGrid', label: 'shop' },
  contact_form: { sectionKey: 'contactForm', label: 'contact form' },
  userAccounts: { sectionKey: 'loginForm', label: 'sign-in' },
};

export interface UnderstandOptions {
  clientBusinessType?: BusinessTypeId;
  aiClassification?: {
    businessType: BusinessTypeId;
    moods: MoodId[];
    confidence: Confidence;
  };
}

export function understandRequest(
  requestText: string,
  analysis: Analysis | null,
  _answers: Answer[],
  options: UnderstandOptions = {},
): Understanding {
  const safeText = requestText ?? '';

  // 1. Business types (B.2 & B.3)
  const typeHits: Array<{
    id: Exclude<BusinessTypeId, 'other'>;
    distinctCount: number;
    firstQuote: Quote;
    hasNonAmbiguous: boolean;
  }> = [];

  for (const [typeId, keywords] of Object.entries(BUSINESS_TYPE_KEYWORDS) as Array<
    [Exclude<BusinessTypeId, 'other'>, readonly string[]]
  >) {
    let distinctCount = 0;
    let firstQuote: Quote | null = null;
    let hasNonAmbiguous = false;

    for (const kw of keywords) {
      const hit = findFirstNonNegated(safeText, kw, true);
      if (hit) {
        distinctCount += 1;
        if (!firstQuote || hit.start < firstQuote.start) {
          firstQuote = hit;
        }
        if (!AMBIGUOUS_KEYWORDS.has(kw)) {
          hasNonAmbiguous = true;
        }
      }
    }

    if (distinctCount > 0 && firstQuote) {
      typeHits.push({
        id: typeId,
        distinctCount,
        firstQuote,
        hasNonAmbiguous,
      });
    }
  }

  typeHits.sort((a, b) => b.distinctCount - a.distinctCount);

  let businessType: Understanding['businessType'];
  if (options.clientBusinessType) {
    businessType = {
      id: options.clientBusinessType,
      confidence: 'high',
      source: 'client',
    };
  } else if (typeHits.length === 0) {
    if (options.aiClassification && options.aiClassification.businessType !== 'other') {
      businessType = {
        id: options.aiClassification.businessType,
        confidence: options.aiClassification.confidence,
        source: 'ai',
      };
    } else {
      businessType = {
        id: 'other',
        confidence: 'low',
        source: 'default',
        likelyTypes: [
          'agency_consulting',
          'portfolio_creative',
          'cafe_restaurant',
          'professional_services',
        ],
      };
    }
  } else {
    const top = typeHits[0];
    const tied =
      typeHits.length > 1 && typeHits[1].distinctCount === top.distinctCount;

    if (tied) {
      const likelyTypes = typeHits
        .filter((h) => h.distinctCount === top.distinctCount)
        .map((h) => h.id)
        .slice(0, 4);

      if (options.aiClassification && options.aiClassification.businessType !== 'other') {
        businessType = {
          id: options.aiClassification.businessType,
          confidence: options.aiClassification.confidence,
          source: 'ai',
          likelyTypes,
        };
      } else {
        businessType = {
          id: 'other',
          confidence: 'low',
          source: 'default',
          likelyTypes,
        };
      }
    } else {
      const confidence: Confidence =
        top.distinctCount >= 2 || top.hasNonAmbiguous ? 'high' : 'medium';
      businessType = {
        id: top.id,
        confidence,
        quote: top.firstQuote,
        source: 'request',
      };
    }
  }

  // 2. Moods (B.4, max 3)
  const moodHits: Array<{ id: MoodId; quote: Quote }> = [];
  for (const moodId of MOOD_IDS) {
    let earliest: Quote | null = null;
    for (const kw of MOOD_KEYWORDS[moodId]) {
      const hit = findFirstNonNegated(safeText, kw, false);
      if (hit && (!earliest || hit.start < earliest.start)) {
        earliest = hit;
      }
    }
    if (earliest) {
      moodHits.push({ id: moodId, quote: earliest });
    }
  }
  moodHits.sort((a, b) => a.quote.start - b.quote.start);
  const moods = moodHits.slice(0, 3);

  // 3. Explicit & negated colours (B.5, max 2 explicit)
  const explicitColourHits: Array<{ id: string; hex: string; quote: Quote }> = [];
  const excludedColours: Array<{ id: string; quote: Quote }> = [];

  for (const [colourId, hex] of Object.entries(COLOUR_WORDS)) {
    const negs = findNegatedMatches(safeText, colourId, false);
    if (negs.length > 0) {
      excludedColours.push({ id: colourId, quote: negs[0] });
    } else {
      const hit = findFirstNonNegated(safeText, colourId, false);
      if (hit) {
        explicitColourHits.push({ id: colourId, hex, quote: hit });
      }
    }
  }
  explicitColourHits.sort((a, b) => a.quote.start - b.quote.start);
  const explicitColours = explicitColourHits.slice(0, 2);

  // 4. Explicit sections & negations (B.7 & B.8)
  const maskedText = maskMultiWordKeywords(safeText);
  const explicitSections: Understanding['explicitSections'] = [];
  const excluded: Understanding['excluded'] = [];
  const seenExplicitKeys = new Set<string>();
  const seenExcludedKeys = new Set<string>();

  for (const rule of EXPLICIT_SECTION_RULES) {
    let firstPositive: Quote | null = null;
    let firstNegative: Quote | null = null;

    for (const phrase of rule.phrases) {
      const negs = findNegatedMatches(maskedText, phrase, false);
      if (negs.length > 0 && (!firstNegative || negs[0].start < firstNegative.start)) {
        firstNegative = negs[0];
      }
      const pos = findFirstNonNegated(maskedText, phrase, false);
      if (pos && (!firstPositive || pos.start < firstPositive.start)) {
        firstPositive = pos;
      }
    }

    if (firstNegative && !firstPositive) {
      for (const sec of rule.sections) {
        if (!seenExcludedKeys.has(sec.sectionKey)) {
          seenExcludedKeys.add(sec.sectionKey);
          excluded.push({
            sectionKey: sec.sectionKey,
            label: rule.label,
            quote: firstNegative,
          });
        }
      }
    } else if (firstPositive) {
      for (const sec of rule.sections) {
        if (!seenExplicitKeys.has(sec.sectionKey) && !seenExcludedKeys.has(sec.sectionKey)) {
          seenExplicitKeys.add(sec.sectionKey);
          explicitSections.push({
            sectionKey: sec.sectionKey,
            variantHint: sec.variantHint,
            quote: firstPositive,
          });
        }
      }
    }
  }

  // Reuse engine's negation detection from analysis items
  if (analysis?.items) {
    for (const item of analysis.items) {
      if (
        item.label === 'missing' &&
        item.quote &&
        /not needed|excluded|negat/i.test(item.reason)
      ) {
        const mapped = TOPIC_TO_EXCLUSION[item.topicId];
        if (mapped && !seenExcludedKeys.has(mapped.sectionKey)) {
          seenExcludedKeys.add(mapped.sectionKey);
          excluded.push({
            sectionKey: mapped.sectionKey,
            label: mapped.label,
            quote: item.quote,
          });
        }
      }
    }
  }

  return {
    businessType,
    moods,
    explicitColours,
    excludedColours,
    explicitSections,
    excluded,
  };
}
