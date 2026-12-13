import { newId } from './ids';
import type { Block, BlockType } from './schema';

export type ShelfGroup = 'Navigation' | 'Sections' | 'Forms' | 'Commerce' | 'Footer';
export type PickerCategory =
  | 'Top and bottom'
  | 'Content'
  | 'Pictures'
  | 'Forms'
  | 'Shop and payment'
  | 'People and trust'
  | 'Information';

export interface BlockCatalogEntry {
  type: BlockType;
  label: string;
  group: ShelfGroup;
  category?: PickerCategory;
  aliases?: readonly string[];
  tier: 1 | 2;
  purpose: string;
  variants: readonly string[];
  maxPerPage: number;
}

export const DEFAULT_COPY = {
  headline: 'Your headline goes here',
  subtext: 'A short line about what you do',
  sectionHeading: 'Section heading',
  body: 'Replace this with a short paragraph about your business.',
  button: 'Get started',
  featureTitle: 'Feature title',
  featureText: 'A short description.',
  siteName: 'Your site name',
} as const;

export const BLOCK_CATALOG: readonly BlockCatalogEntry[] = [
  {
    type: 'header',
    label: 'Header',
    group: 'Navigation',
    tier: 1,
    purpose: 'Site name and page links at the top.',
    variants: ['simple', 'centered', 'withButton'],
    maxPerPage: 1,
  },
  {
    type: 'hero',
    label: 'Hero',
    group: 'Sections',
    tier: 1,
    purpose: 'Main opening headline and call to action.',
    variants: ['textOnly', 'centered', 'imageRight', 'imageLeft'],
    maxPerPage: 1,
  },
  {
    type: 'text',
    label: 'Text',
    group: 'Sections',
    tier: 1,
    purpose: 'Heading and body copy in one or two columns.',
    variants: ['single', 'twoColumn'],
    maxPerPage: 6,
  },
  {
    type: 'features',
    label: 'Features',
    group: 'Sections',
    tier: 1,
    purpose: 'Highlight key points as cards, a list, or numbered items.',
    variants: ['cards', 'list', 'numbered'],
    maxPerPage: 6,
  },
  {
    type: 'gallery',
    label: 'Gallery',
    group: 'Sections',
    tier: 2,
    purpose: 'Grid of placeholder image frames.',
    variants: ['grid3', 'grid4'],
    maxPerPage: 6,
  },
  {
    type: 'ctaBanner',
    label: 'CTA banner',
    group: 'Sections',
    tier: 2,
    purpose: 'Focused call-to-action band.',
    variants: ['default'],
    maxPerPage: 6,
  },
  {
    type: 'blogList',
    label: 'Blog list',
    group: 'Sections',
    tier: 2,
    purpose: 'Preview of recent articles or news.',
    variants: ['cards', 'list'],
    maxPerPage: 6,
  },
  {
    type: 'contactForm',
    label: 'Contact form',
    group: 'Forms',
    tier: 1,
    purpose: 'Demo inquiry form for visitors.',
    variants: ['basic', 'detailed'],
    maxPerPage: 6,
  },
  {
    type: 'loginForm',
    label: 'Login form',
    group: 'Forms',
    tier: 1,
    purpose: 'Demo sign-in form for returning visitors.',
    variants: ['card', 'split'],
    maxPerPage: 6,
  },
  {
    type: 'registerForm',
    label: 'Register form',
    group: 'Forms',
    tier: 2,
    purpose: 'Demo account creation form.',
    variants: ['card', 'split'],
    maxPerPage: 6,
  },
  {
    type: 'newsletter',
    label: 'Newsletter',
    group: 'Forms',
    tier: 2,
    purpose: 'Simple email sign-up strip.',
    variants: ['default'],
    maxPerPage: 6,
  },
  {
    type: 'shopGrid',
    label: 'Shop grid',
    group: 'Commerce',
    tier: 2,
    purpose: 'Grid of product cards with action button.',
    variants: ['grid3', 'grid4'],
    maxPerPage: 6,
  },
  {
    type: 'footer',
    label: 'Footer',
    group: 'Footer',
    tier: 1,
    purpose: 'Closing band at the bottom of the page.',
    variants: ['simple', 'columns'],
    maxPerPage: 1,
  },
  {
    type: 'aboutBio',
    label: 'About us',
    group: 'Sections',
    category: 'Content',
    aliases: ['about', 'story', 'bio', 'our story'],
    tier: 2,
    purpose: 'Share your story beside a picture.',
    variants: ['pictureLeft', 'pictureRight'],
    maxPerPage: 3,
  },
  {
    type: 'cardGrid',
    label: 'Highlights / Services',
    group: 'Sections',
    category: 'Content',
    aliases: ['cards', 'services', 'highlights', 'listings', 'rooms'],
    tier: 2,
    purpose: 'A grid of cards for services, highlights, or listings.',
    variants: ['highlights', 'services', 'withPrice'],
    maxPerPage: 4,
  },
  {
    type: 'steps',
    label: 'How it works',
    group: 'Sections',
    category: 'Content',
    aliases: ['process', 'steps', 'how it works'],
    tier: 2,
    purpose: 'Show steps in order or as a timeline.',
    variants: ['numbered', 'timeline'],
    maxPerPage: 3,
  },
  {
    type: 'stats',
    label: 'Numbers',
    group: 'Sections',
    category: 'Content',
    aliases: ['stats', 'statistics', 'numbers', 'metrics'],
    tier: 2,
    purpose: 'Highlight three or four key figures.',
    variants: ['three', 'four'],
    maxPerPage: 3,
  },
  {
    type: 'testimonials',
    label: 'Reviews',
    group: 'Sections',
    category: 'People and trust',
    aliases: ['testimonials', 'reviews', 'quotes'],
    tier: 2,
    purpose: 'Customer quotes in cards or a single spotlight.',
    variants: ['cards', 'quote'],
    maxPerPage: 3,
  },
  {
    type: 'faq',
    label: 'Questions and answers',
    group: 'Sections',
    category: 'Information',
    aliases: ['faq', 'faqs', 'questions', 'answers'],
    tier: 2,
    purpose: 'Expandable questions and answers.',
    variants: ['accordion'],
    maxPerPage: 3,
  },
  {
    type: 'team',
    label: 'Our team',
    group: 'Sections',
    category: 'People and trust',
    aliases: ['team', 'staff', 'doctors', 'people'],
    tier: 2,
    purpose: 'Introduce the people behind your site.',
    variants: ['grid', 'list'],
    maxPerPage: 2,
  },
  {
    type: 'logoStrip',
    label: 'Logos strip',
    group: 'Sections',
    category: 'People and trust',
    aliases: ['logos', 'clients', 'trusted by', 'partners'],
    tier: 2,
    purpose: 'Display partner or client logos.',
    variants: ['boxes', 'images'],
    maxPerPage: 3,
  },
  {
    type: 'menuList',
    label: 'Menu or price list',
    group: 'Sections',
    category: 'Information',
    aliases: ['menu', 'food', 'drinks', 'price list', 'services list'],
    tier: 2,
    purpose: 'List dishes, drinks, or services with prices.',
    variants: ['twoColumns', 'withPhotos', 'priceList'],
    maxPerPage: 4,
  },
  {
    type: 'openingHours',
    label: 'Opening hours',
    group: 'Sections',
    category: 'Information',
    aliases: ['hours', 'opening hours', 'timings', 'schedule'],
    tier: 2,
    purpose: 'Show when you are open each day.',
    variants: ['table', 'compact'],
    maxPerPage: 2,
  },
  {
    type: 'mapLocation',
    label: 'Map and address',
    group: 'Sections',
    category: 'Information',
    aliases: ['map', 'location', 'address', 'directions', 'find us'],
    tier: 2,
    purpose: 'Show your street address and a map placeholder.',
    variants: ['default'],
    maxPerPage: 2,
  },
  {
    type: 'pricingTable',
    label: 'Pricing plans',
    group: 'Sections',
    category: 'Information',
    aliases: ['pricing', 'plans', 'packages', 'tiers'],
    tier: 2,
    purpose: 'Compare 2 to 4 plans with prices.',
    variants: ['plans', 'toggle'],
    maxPerPage: 2,
  },
  {
    type: 'bookingForm',
    label: 'Booking form',
    group: 'Forms',
    category: 'Forms',
    aliases: ['booking', 'book', 'appointment', 'reservation', 'reserve'],
    tier: 2,
    purpose: 'Let visitors request an appointment or table.',
    variants: ['appointment', 'tableReservation', 'enquiry'],
    maxPerPage: 2,
  },
  {
    type: 'videoSection',
    label: 'Video',
    group: 'Sections',
    category: 'Pictures',
    aliases: ['video', 'reel', 'film'],
    tier: 2,
    purpose: 'A placeholder frame for a video.',
    variants: ['placeholder'],
    maxPerPage: 3,
  },
  {
    type: 'announcementBar',
    label: 'Notice strip',
    group: 'Navigation',
    category: 'Top and bottom',
    aliases: ['announcement', 'notice', 'banner', 'promo strip'],
    tier: 2,
    purpose: 'A slim strip at the top for an important note.',
    variants: ['default'],
    maxPerPage: 1,
  },
  {
    type: 'productDetail',
    label: 'Product page',
    group: 'Commerce',
    category: 'Shop and payment',
    aliases: ['product', 'item', 'detail'],
    tier: 2,
    purpose: 'Showcase one product with price and button.',
    variants: ['default'],
    maxPerPage: 2,
  },
  {
    type: 'cart',
    label: 'Shopping cart',
    group: 'Commerce',
    category: 'Shop and payment',
    aliases: ['cart', 'basket', 'bag', 'pay'],
    tier: 2,
    purpose: 'A demo cart table with totals.',
    variants: ['default'],
    maxPerPage: 1,
  },
  {
    type: 'checkoutForm',
    label: 'Checkout and payment',
    group: 'Commerce',
    category: 'Shop and payment',
    aliases: ['checkout', 'pay', 'payment', 'payments', 'card', 'upi'],
    tier: 2,
    purpose: 'Demo checkout and payment layout (no real payment).',
    variants: ['onePage', 'steps'],
    maxPerPage: 1,
  },
  {
    type: 'orderConfirmation',
    label: 'Order confirmed',
    group: 'Commerce',
    category: 'Shop and payment',
    aliases: ['confirmation', 'order', 'receipt', 'thank you', 'pay'],
    tier: 2,
    purpose: 'Demo order confirmation summary.',
    variants: ['summary', 'nextSteps'],
    maxPerPage: 1,
  },
] as const;

export const BLOCK_CATALOG_MAP: Record<BlockType, BlockCatalogEntry> =
  Object.fromEntries(
    BLOCK_CATALOG.map((entry) => [entry.type, entry]),
  ) as Record<BlockType, BlockCatalogEntry>;

export const SHELF_GROUPS: readonly ShelfGroup[] = [
  'Navigation',
  'Sections',
  'Forms',
  'Commerce',
  'Footer',
] as const;

export function getMaxPerPage(type: BlockType): number {
  return BLOCK_CATALOG_MAP[type].maxPerPage;
}

export interface CreateBlockOptions {
  siteName?: string;
  fromTopicId?: string;
  starter?: boolean;
  gradientEnabled?: boolean;
}

export function createDefaultBlock(
  type: BlockType,
  options: CreateBlockOptions = {},
): Block {
  const id = newId('b');
  const siteName = (options.siteName ?? DEFAULT_COPY.siteName).slice(0, 30) || DEFAULT_COPY.siteName;
  const baseMeta: { fromTopicId?: string; starter?: boolean } = {};
  if (options.fromTopicId) baseMeta.fromTopicId = options.fromTopicId;
  if (options.starter !== undefined) baseMeta.starter = options.starter;

  switch (type) {
    case 'header':
      return {
        id,
        type: 'header',
        variant: 'simple',
        props: {
          background: 'default',
          spacing: 'inherit',
          siteName,
          navStyle: 'links',
        },
        ...baseMeta,
      };
    case 'hero':
      return {
        id,
        type: 'hero',
        variant: 'textOnly',
        props: {
          background: 'default',
          spacing: 'inherit',
          headline: DEFAULT_COPY.headline,
          subtext: DEFAULT_COPY.subtext,
          primaryLabel: DEFAULT_COPY.button,
          secondaryLabel: '',
        },
        ...baseMeta,
      };
    case 'text':
      return {
        id,
        type: 'text',
        variant: 'single',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          body: DEFAULT_COPY.body,
          align: 'left',
        },
        ...baseMeta,
      };
    case 'features':
      return {
        id,
        type: 'features',
        variant: 'cards',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          items: [
            { title: DEFAULT_COPY.featureTitle, text: DEFAULT_COPY.featureText },
            { title: DEFAULT_COPY.featureTitle, text: DEFAULT_COPY.featureText },
            { title: DEFAULT_COPY.featureTitle, text: DEFAULT_COPY.featureText },
          ],
        },
        ...baseMeta,
      };
    case 'contactForm':
      return {
        id,
        type: 'contactForm',
        variant: 'basic',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          fields: ['name', 'email', 'message'],
          submitLabel: 'Send message',
        },
        ...baseMeta,
      };
    case 'loginForm':
      return {
        id,
        type: 'loginForm',
        variant: 'card',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Sign in',
          showRemember: true,
          showForgot: true,
          submitLabel: 'Sign in',
          altLabel: 'Create an account',
        },
        ...baseMeta,
      };
    case 'footer':
      return {
        id,
        type: 'footer',
        variant: 'simple',
        props: {
          background: 'default',
          spacing: 'inherit',
          siteName,
          copyright: '',
        },
        ...baseMeta,
      };
    case 'registerForm':
      return {
        id,
        type: 'registerForm',
        variant: 'card',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Create your account',
          fields: ['name', 'email', 'password', 'confirmPassword'],
          showTerms: true,
          submitLabel: 'Create account',
        },
        ...baseMeta,
      };
    case 'newsletter':
      return {
        id,
        type: 'newsletter',
        variant: 'default',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          buttonLabel: 'Subscribe',
        },
        ...baseMeta,
      };
    case 'ctaBanner':
      return {
        id,
        type: 'ctaBanner',
        variant: 'default',
        props: {
          background: options.gradientEnabled ? 'gradient' : 'primary',
          spacing: 'inherit',
          heading: DEFAULT_COPY.headline,
          subtext: DEFAULT_COPY.subtext,
          buttonLabel: DEFAULT_COPY.button,
        },
        ...baseMeta,
      };
    case 'gallery':
      return {
        id,
        type: 'gallery',
        variant: 'grid3',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          count: 6,
          ratio: '4:3',
        },
        ...baseMeta,
      };
    case 'blogList':
      return {
        id,
        type: 'blogList',
        variant: 'cards',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          count: 3,
        },
        ...baseMeta,
      };
    case 'shopGrid':
      return {
        id,
        type: 'shopGrid',
        variant: 'grid3',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          count: 3,
          buttonLabel: 'Add to cart',
        },
        ...baseMeta,
      };
    case 'aboutBio':
      return {
        id,
        type: 'aboutBio',
        variant: 'pictureLeft',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'About us',
          body: DEFAULT_COPY.body,
        },
        ...baseMeta,
      };
    case 'cardGrid':
      return {
        id,
        type: 'cardGrid',
        variant: 'highlights',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: DEFAULT_COPY.sectionHeading,
          columns: 3,
          items: [
            { title: 'First highlight', text: DEFAULT_COPY.featureText },
            { title: 'Second highlight', text: DEFAULT_COPY.featureText },
            { title: 'Third highlight', text: DEFAULT_COPY.featureText },
          ],
        },
        ...baseMeta,
      };
    case 'steps':
      return {
        id,
        type: 'steps',
        variant: 'numbered',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'How it works',
          items: [
            { title: 'Step one', text: 'Tell us what you need.' },
            { title: 'Step two', text: 'We prepare your plan.' },
            { title: 'Step three', text: 'Launch and enjoy.' },
          ],
        },
        ...baseMeta,
      };
    case 'stats':
      return {
        id,
        type: 'stats',
        variant: 'three',
        props: {
          background: 'surface',
          spacing: 'inherit',
          heading: 'By the numbers',
          items: [
            { value: '10+', label: 'Years serving clients' },
            { value: '500+', label: 'Happy customers' },
            { value: '4.9', label: 'Average rating' },
          ],
        },
        ...baseMeta,
      };
    case 'testimonials':
      return {
        id,
        type: 'testimonials',
        variant: 'cards',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'What people say',
          items: [
            { quote: 'Warm, reliable, and easy to work with.', author: 'Alex M.', role: 'Client' },
            { quote: 'Everything was clear from day one.', author: 'Priya S.', role: 'Customer' },
          ],
        },
        ...baseMeta,
      };
    case 'faq':
      return {
        id,
        type: 'faq',
        variant: 'accordion',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Questions and answers',
          items: [
            { question: 'How do I get started?', answer: 'Send us a message using the form on the contact page.' },
            { question: 'What are your hours?', answer: 'We are open Monday to Saturday.' },
          ],
        },
        ...baseMeta,
      };
    case 'team':
      return {
        id,
        type: 'team',
        variant: 'grid',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Our team',
          items: [
            { name: 'Samira Patel', role: 'Founder' },
            { name: 'Jordan Lee', role: 'Lead specialist' },
            { name: 'Maya Chen', role: 'Operations' },
          ],
        },
        ...baseMeta,
      };
    case 'logoStrip':
      return {
        id,
        type: 'logoStrip',
        variant: 'boxes',
        props: {
          background: 'surface',
          spacing: 'inherit',
          heading: 'Trusted by',
          items: ['Northstar', 'Oakwood', 'Harbour', 'Suncrest'],
        },
        ...baseMeta,
      };
    case 'menuList':
      return {
        id,
        type: 'menuList',
        variant: 'twoColumns',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Menu',
          currency: '$',
          items: [
            { name: 'House coffee', description: 'Freshly brewed daily', price: '4.00' },
            { name: 'Seasonal pastry', description: 'Baked each morning', price: '4.50' },
            { name: 'Lunch plate', description: 'Made to order', price: '12.00' },
          ],
        },
        ...baseMeta,
      };
    case 'openingHours':
      return {
        id,
        type: 'openingHours',
        variant: 'table',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Opening hours',
          items: [
            { day: 'Monday - Friday', hours: '8:00 AM - 6:00 PM' },
            { day: 'Saturday', hours: '9:00 AM - 5:00 PM' },
            { day: 'Sunday', hours: 'Closed' },
          ],
        },
        ...baseMeta,
      };
    case 'mapLocation':
      return {
        id,
        type: 'mapLocation',
        variant: 'default',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Find us',
          address: '123 Main Street, Town Centre',
          note: 'Street parking available nearby.',
        },
        ...baseMeta,
      };
    case 'pricingTable':
      return {
        id,
        type: 'pricingTable',
        variant: 'plans',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Pricing plans',
          currency: '$',
          items: [
            { name: 'Starter', price: '29/mo', description: 'For individuals getting started.', buttonLabel: 'Choose Starter' },
            { name: 'Standard', price: '59/mo', description: 'For growing teams.', buttonLabel: 'Choose Standard' },
            { name: 'Plus', price: '99/mo', description: 'Everything included.', buttonLabel: 'Choose Plus' },
          ],
        },
        ...baseMeta,
      };
    case 'bookingForm':
      return {
        id,
        type: 'bookingForm',
        variant: 'appointment',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Book a visit',
          submitLabel: 'Request booking',
        },
        ...baseMeta,
      };
    case 'videoSection':
      return {
        id,
        type: 'videoSection',
        variant: 'placeholder',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Watch our story',
          caption: 'A short introduction video.',
        },
        ...baseMeta,
      };
    case 'announcementBar':
      return {
        id,
        type: 'announcementBar',
        variant: 'default',
        props: {
          background: 'primary',
          spacing: 'inherit',
          text: 'Welcome! Book online or visit us this week.',
          linkLabel: 'Learn more',
        },
        ...baseMeta,
      };
    case 'productDetail':
      return {
        id,
        type: 'productDetail',
        variant: 'default',
        props: {
          background: 'default',
          spacing: 'inherit',
          title: 'Featured item',
          price: '$24.00',
          description: 'A short description of this item.',
          buttonLabel: 'Add to cart',
        },
        ...baseMeta,
      };
    case 'cart':
      return {
        id,
        type: 'cart',
        variant: 'default',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Your cart',
          currency: '$',
          buttonLabel: 'Proceed to checkout',
        },
        ...baseMeta,
      };
    case 'checkoutForm':
      return {
        id,
        type: 'checkoutForm',
        variant: 'onePage',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Checkout',
          currency: '$',
          paymentMethods: ['Card', 'UPI', 'Net banking', 'Cash on delivery', 'Wallet'],
          submitLabel: 'Place demo order',
        },
        ...baseMeta,
      };
    case 'orderConfirmation':
      return {
        id,
        type: 'orderConfirmation',
        variant: 'summary',
        props: {
          background: 'default',
          spacing: 'inherit',
          heading: 'Order confirmed',
          message: 'Thank you for your demo order. A confirmation summary is below.',
          currency: '$',
        },
        ...baseMeta,
      };
  }
}
