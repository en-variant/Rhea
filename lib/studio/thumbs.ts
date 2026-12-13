import { BLOCK_TYPES, type BlockType } from './schema';

export interface ThumbRect {
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  tone: 'strong' | 'mid' | 'soft' | 'accent';
}

export interface ThumbSpec {
  id: BlockType;
  layout: string;
  rects: readonly ThumbRect[];
}

export const THUMB_SPECS: Record<BlockType, ThumbSpec> = {
  header: {
    id: 'header',
    layout: 'bar',
    rects: [
      { x: 10, y: 12, w: 32, h: 10, rx: 3, tone: 'strong' },
      { x: 86, y: 14, w: 18, h: 6, rx: 2, tone: 'soft' },
      { x: 108, y: 14, w: 18, h: 6, rx: 2, tone: 'soft' },
      { x: 132, y: 11, w: 28, h: 12, rx: 4, tone: 'accent' },
    ],
  },
  hero: {
    id: 'hero',
    layout: 'split-hero',
    rects: [
      { x: 10, y: 14, w: 72, h: 12, rx: 3, tone: 'strong' },
      { x: 10, y: 31, w: 62, h: 7, rx: 2, tone: 'mid' },
      { x: 10, y: 45, w: 36, h: 12, rx: 4, tone: 'accent' },
      { x: 96, y: 12, w: 64, h: 48, rx: 6, tone: 'soft' },
    ],
  },
  text: {
    id: 'text',
    layout: 'prose',
    rects: [
      { x: 16, y: 12, w: 68, h: 10, rx: 3, tone: 'strong' },
      { x: 16, y: 28, w: 132, h: 6, rx: 2, tone: 'soft' },
      { x: 16, y: 39, w: 124, h: 6, rx: 2, tone: 'soft' },
      { x: 16, y: 50, w: 96, h: 6, rx: 2, tone: 'soft' },
    ],
  },
  features: {
    id: 'features',
    layout: 'three-col',
    rects: [
      { x: 46, y: 8, w: 78, h: 8, rx: 2, tone: 'strong' },
      { x: 12, y: 22, w: 44, h: 40, rx: 5, tone: 'soft' },
      { x: 63, y: 22, w: 44, h: 40, rx: 5, tone: 'soft' },
      { x: 114, y: 22, w: 44, h: 40, rx: 5, tone: 'soft' },
    ],
  },
  contactForm: {
    id: 'contactForm',
    layout: 'form-stack',
    rects: [
      { x: 24, y: 8, w: 64, h: 8, rx: 2, tone: 'strong' },
      { x: 24, y: 21, w: 122, h: 9, rx: 3, tone: 'soft' },
      { x: 24, y: 34, w: 122, h: 16, rx: 3, tone: 'soft' },
      { x: 24, y: 54, w: 42, h: 10, rx: 4, tone: 'accent' },
    ],
  },
  loginForm: {
    id: 'loginForm',
    layout: 'centered-auth',
    rects: [
      { x: 48, y: 10, w: 74, h: 52, rx: 6, tone: 'soft' },
      { x: 58, y: 16, w: 46, h: 8, rx: 2, tone: 'strong' },
      { x: 58, y: 29, w: 54, h: 8, rx: 3, tone: 'mid' },
      { x: 58, y: 45, w: 38, h: 10, rx: 4, tone: 'accent' },
    ],
  },
  footer: {
    id: 'footer',
    layout: 'footer-band',
    rects: [
      { x: 10, y: 24, w: 150, h: 36, rx: 4, tone: 'mid' },
      { x: 18, y: 32, w: 36, h: 8, rx: 2, tone: 'strong' },
      { x: 96, y: 32, w: 22, h: 6, rx: 2, tone: 'soft' },
      { x: 124, y: 32, w: 24, h: 6, rx: 2, tone: 'soft' },
    ],
  },
  registerForm: {
    id: 'registerForm',
    layout: 'register-card',
    rects: [
      { x: 42, y: 8, w: 86, h: 56, rx: 6, tone: 'soft' },
      { x: 52, y: 14, w: 50, h: 7, rx: 2, tone: 'strong' },
      { x: 52, y: 25, w: 66, h: 7, rx: 2, tone: 'mid' },
      { x: 52, y: 35, w: 66, h: 7, rx: 2, tone: 'mid' },
      { x: 52, y: 47, w: 42, h: 10, rx: 4, tone: 'accent' },
    ],
  },
  newsletter: {
    id: 'newsletter',
    layout: 'inline-optin',
    rects: [
      { x: 16, y: 16, w: 138, h: 40, rx: 6, tone: 'soft' },
      { x: 26, y: 22, w: 64, h: 8, rx: 2, tone: 'strong' },
      { x: 26, y: 36, w: 78, h: 12, rx: 3, tone: 'mid' },
      { x: 108, y: 36, w: 36, h: 12, rx: 4, tone: 'accent' },
    ],
  },
  ctaBanner: {
    id: 'ctaBanner',
    layout: 'banner-cta',
    rects: [
      { x: 10, y: 14, w: 150, h: 44, rx: 6, tone: 'strong' },
      { x: 22, y: 23, w: 78, h: 9, rx: 2, tone: 'soft' },
      { x: 22, y: 37, w: 56, h: 6, rx: 2, tone: 'mid' },
      { x: 114, y: 29, w: 36, h: 14, rx: 4, tone: 'accent' },
    ],
  },
  gallery: {
    id: 'gallery',
    layout: 'masonry-grid',
    rects: [
      { x: 12, y: 10, w: 44, h: 24, rx: 4, tone: 'mid' },
      { x: 63, y: 10, w: 44, h: 24, rx: 4, tone: 'soft' },
      { x: 114, y: 10, w: 44, h: 24, rx: 4, tone: 'mid' },
      { x: 12, y: 38, w: 44, h: 24, rx: 4, tone: 'soft' },
      { x: 63, y: 38, w: 44, h: 24, rx: 4, tone: 'mid' },
      { x: 114, y: 38, w: 44, h: 24, rx: 4, tone: 'soft' },
    ],
  },
  blogList: {
    id: 'blogList',
    layout: 'article-cards',
    rects: [
      { x: 12, y: 10, w: 44, h: 52, rx: 5, tone: 'soft' },
      { x: 16, y: 14, w: 36, h: 18, rx: 3, tone: 'mid' },
      { x: 63, y: 10, w: 44, h: 52, rx: 5, tone: 'soft' },
      { x: 67, y: 14, w: 36, h: 18, rx: 3, tone: 'mid' },
      { x: 114, y: 10, w: 44, h: 52, rx: 5, tone: 'soft' },
      { x: 118, y: 14, w: 36, h: 18, rx: 3, tone: 'mid' },
    ],
  },
  shopGrid: {
    id: 'shopGrid',
    layout: 'product-grid',
    rects: [
      { x: 14, y: 10, w: 42, h: 52, rx: 5, tone: 'soft' },
      { x: 20, y: 46, w: 28, h: 10, rx: 3, tone: 'accent' },
      { x: 64, y: 10, w: 42, h: 52, rx: 5, tone: 'soft' },
      { x: 70, y: 46, w: 28, h: 10, rx: 3, tone: 'accent' },
      { x: 114, y: 10, w: 42, h: 52, rx: 5, tone: 'soft' },
      { x: 120, y: 46, w: 28, h: 10, rx: 3, tone: 'accent' },
    ],
  },
  announcementBar: {
    id: 'announcementBar',
    layout: 'top-ribbon',
    rects: [
      { x: 8, y: 24, w: 154, h: 20, rx: 4, tone: 'accent' },
      { x: 38, y: 31, w: 94, h: 6, rx: 2, tone: 'soft' },
    ],
  },
  menuList: {
    id: 'menuList',
    layout: 'menu-rows',
    rects: [
      { x: 14, y: 10, w: 54, h: 8, rx: 2, tone: 'strong' },
      { x: 14, y: 24, w: 100, h: 8, rx: 2, tone: 'soft' },
      { x: 132, y: 24, w: 22, h: 8, rx: 2, tone: 'accent' },
      { x: 14, y: 37, w: 100, h: 8, rx: 2, tone: 'soft' },
      { x: 132, y: 37, w: 22, h: 8, rx: 2, tone: 'accent' },
      { x: 14, y: 50, w: 100, h: 8, rx: 2, tone: 'soft' },
      { x: 132, y: 50, w: 22, h: 8, rx: 2, tone: 'accent' },
    ],
  },
  pricingTable: {
    id: 'pricingTable',
    layout: 'pricing-tiers',
    rects: [
      { x: 12, y: 14, w: 44, h: 48, rx: 5, tone: 'soft' },
      { x: 63, y: 8, w: 44, h: 54, rx: 5, tone: 'strong' },
      { x: 71, y: 46, w: 28, h: 10, rx: 3, tone: 'accent' },
      { x: 114, y: 14, w: 44, h: 48, rx: 5, tone: 'soft' },
    ],
  },
  bookingForm: {
    id: 'bookingForm',
    layout: 'calendar-form',
    rects: [
      { x: 14, y: 10, w: 68, h: 52, rx: 5, tone: 'soft' },
      { x: 20, y: 16, w: 42, h: 8, rx: 2, tone: 'strong' },
      { x: 90, y: 10, w: 66, h: 18, rx: 4, tone: 'mid' },
      { x: 90, y: 33, w: 66, h: 14, rx: 4, tone: 'soft' },
      { x: 90, y: 51, w: 42, h: 11, rx: 4, tone: 'accent' },
    ],
  },
  testimonials: {
    id: 'testimonials',
    layout: 'quote-cards',
    rects: [
      { x: 14, y: 14, w: 68, h: 44, rx: 6, tone: 'soft' },
      { x: 22, y: 22, w: 14, h: 14, rx: 7, tone: 'accent' },
      { x: 42, y: 24, w: 32, h: 7, rx: 2, tone: 'strong' },
      { x: 88, y: 14, w: 68, h: 44, rx: 6, tone: 'soft' },
      { x: 96, y: 22, w: 14, h: 14, rx: 7, tone: 'accent' },
      { x: 116, y: 24, w: 32, h: 7, rx: 2, tone: 'strong' },
    ],
  },
  faq: {
    id: 'faq',
    layout: 'accordion-list',
    rects: [
      { x: 16, y: 10, w: 138, h: 12, rx: 3, tone: 'strong' },
      { x: 16, y: 26, w: 138, h: 12, rx: 3, tone: 'soft' },
      { x: 16, y: 42, w: 138, h: 12, rx: 3, tone: 'soft' },
    ],
  },
  team: {
    id: 'team',
    layout: 'avatar-grid',
    rects: [
      { x: 20, y: 12, w: 32, h: 32, rx: 16, tone: 'mid' },
      { x: 16, y: 48, w: 40, h: 7, rx: 2, tone: 'strong' },
      { x: 69, y: 12, w: 32, h: 32, rx: 16, tone: 'mid' },
      { x: 65, y: 48, w: 40, h: 7, rx: 2, tone: 'strong' },
      { x: 118, y: 12, w: 32, h: 32, rx: 16, tone: 'mid' },
      { x: 114, y: 48, w: 40, h: 7, rx: 2, tone: 'strong' },
    ],
  },
  cardGrid: {
    id: 'cardGrid',
    layout: 'two-by-two',
    rects: [
      { x: 16, y: 10, w: 66, h: 24, rx: 5, tone: 'soft' },
      { x: 88, y: 10, w: 66, h: 24, rx: 5, tone: 'soft' },
      { x: 16, y: 38, w: 66, h: 24, rx: 5, tone: 'mid' },
      { x: 88, y: 38, w: 66, h: 24, rx: 5, tone: 'mid' },
    ],
  },
  openingHours: {
    id: 'openingHours',
    layout: 'schedule-table',
    rects: [
      { x: 20, y: 10, w: 130, h: 52, rx: 6, tone: 'soft' },
      { x: 30, y: 18, w: 44, h: 7, rx: 2, tone: 'strong' },
      { x: 30, y: 30, w: 110, h: 6, rx: 2, tone: 'mid' },
      { x: 30, y: 40, w: 110, h: 6, rx: 2, tone: 'mid' },
      { x: 30, y: 50, w: 110, h: 6, rx: 2, tone: 'mid' },
    ],
  },
  mapLocation: {
    id: 'mapLocation',
    layout: 'map-pin',
    rects: [
      { x: 12, y: 12, w: 90, h: 48, rx: 6, tone: 'mid' },
      { x: 50, y: 28, w: 14, h: 14, rx: 7, tone: 'accent' },
      { x: 110, y: 14, w: 48, h: 10, rx: 2, tone: 'strong' },
      { x: 110, y: 29, w: 44, h: 7, rx: 2, tone: 'soft' },
      { x: 110, y: 40, w: 38, h: 7, rx: 2, tone: 'soft' },
    ],
  },
  aboutBio: {
    id: 'aboutBio',
    layout: 'bio-split',
    rects: [
      { x: 14, y: 12, w: 48, h: 48, rx: 8, tone: 'mid' },
      { x: 70, y: 14, w: 68, h: 10, rx: 3, tone: 'strong' },
      { x: 70, y: 29, w: 84, h: 7, rx: 2, tone: 'soft' },
      { x: 70, y: 40, w: 76, h: 7, rx: 2, tone: 'soft' },
      { x: 70, y: 51, w: 54, h: 7, rx: 2, tone: 'soft' },
    ],
  },
  productDetail: {
    id: 'productDetail',
    layout: 'pdp-split',
    rects: [
      { x: 12, y: 10, w: 66, h: 52, rx: 6, tone: 'soft' },
      { x: 86, y: 12, w: 60, h: 10, rx: 2, tone: 'strong' },
      { x: 86, y: 26, w: 32, h: 8, rx: 2, tone: 'mid' },
      { x: 86, y: 40, w: 68, h: 7, rx: 2, tone: 'soft' },
      { x: 86, y: 51, w: 44, h: 11, rx: 4, tone: 'accent' },
    ],
  },
  cart: {
    id: 'cart',
    layout: 'cart-summary',
    rects: [
      { x: 12, y: 12, w: 92, h: 20, rx: 4, tone: 'soft' },
      { x: 12, y: 36, w: 92, h: 20, rx: 4, tone: 'soft' },
      { x: 110, y: 12, w: 48, h: 44, rx: 5, tone: 'mid' },
      { x: 116, y: 42, w: 36, h: 10, rx: 4, tone: 'accent' },
    ],
  },
  checkoutForm: {
    id: 'checkoutForm',
    layout: 'checkout-steps',
    rects: [
      { x: 12, y: 10, w: 90, h: 14, rx: 3, tone: 'soft' },
      { x: 12, y: 28, w: 90, h: 14, rx: 3, tone: 'soft' },
      { x: 12, y: 46, w: 90, h: 16, rx: 3, tone: 'mid' },
      { x: 110, y: 10, w: 48, h: 38, rx: 5, tone: 'soft' },
      { x: 110, y: 51, w: 48, h: 11, rx: 4, tone: 'accent' },
    ],
  },
  orderConfirmation: {
    id: 'orderConfirmation',
    layout: 'receipt-check',
    rects: [
      { x: 46, y: 10, w: 78, h: 52, rx: 6, tone: 'soft' },
      { x: 77, y: 15, w: 16, h: 16, rx: 8, tone: 'accent' },
      { x: 56, y: 36, w: 58, h: 8, rx: 2, tone: 'strong' },
      { x: 62, y: 48, w: 46, h: 6, rx: 2, tone: 'mid' },
    ],
  },
  stats: {
    id: 'stats',
    layout: 'metric-row',
    rects: [
      { x: 12, y: 16, w: 44, h: 40, rx: 5, tone: 'soft' },
      { x: 20, y: 24, w: 28, h: 12, rx: 3, tone: 'accent' },
      { x: 63, y: 16, w: 44, h: 40, rx: 5, tone: 'soft' },
      { x: 71, y: 24, w: 28, h: 12, rx: 3, tone: 'accent' },
      { x: 114, y: 16, w: 44, h: 40, rx: 5, tone: 'soft' },
      { x: 122, y: 24, w: 28, h: 12, rx: 3, tone: 'accent' },
    ],
  },
  logoStrip: {
    id: 'logoStrip',
    layout: 'logo-row',
    rects: [
      { x: 48, y: 12, w: 74, h: 7, rx: 2, tone: 'mid' },
      { x: 12, y: 30, w: 32, h: 16, rx: 4, tone: 'soft' },
      { x: 50, y: 30, w: 32, h: 16, rx: 4, tone: 'soft' },
      { x: 88, y: 30, w: 32, h: 16, rx: 4, tone: 'soft' },
      { x: 126, y: 30, w: 32, h: 16, rx: 4, tone: 'soft' },
    ],
  },
  steps: {
    id: 'steps',
    layout: 'numbered-steps',
    rects: [
      { x: 16, y: 12, w: 14, h: 14, rx: 7, tone: 'accent' },
      { x: 36, y: 14, w: 110, h: 10, rx: 3, tone: 'soft' },
      { x: 16, y: 30, w: 14, h: 14, rx: 7, tone: 'accent' },
      { x: 36, y: 32, w: 110, h: 10, rx: 3, tone: 'soft' },
      { x: 16, y: 48, w: 14, h: 14, rx: 7, tone: 'accent' },
      { x: 36, y: 50, w: 110, h: 10, rx: 3, tone: 'soft' },
    ],
  },
  videoSection: {
    id: 'videoSection',
    layout: 'video-player',
    rects: [
      { x: 24, y: 10, w: 122, h: 52, rx: 6, tone: 'mid' },
      { x: 75, y: 26, w: 20, h: 20, rx: 10, tone: 'accent' },
    ],
  },
};

export function getThumbSpec(type: BlockType): ThumbSpec {
  return THUMB_SPECS[type];
}

export function validateThumbSpecsUniqueness(): { ok: boolean; duplicates: string[] } {
  const seen = new Map<string, BlockType>();
  const duplicates: string[] = [];
  for (const type of BLOCK_TYPES) {
    const spec = THUMB_SPECS[type];
    const sig = JSON.stringify({ layout: spec.layout, rects: spec.rects });
    const prev = seen.get(sig);
    if (prev) {
      duplicates.push(`${prev} == ${type}`);
    } else {
      seen.set(sig, type);
    }
  }
  return { ok: duplicates.length === 0, duplicates };
}
