import type { BlockType } from './schema';

export type StudioStep = 0 | 1 | 2 | 3;

export const STEP_LABELS: Record<StudioStep, string> = {
  0: 'Plan',
  1: 'Look',
  2: 'Pages',
  3: 'Check & Save',
};

export const STEP_PRIMARY_LABELS: Record<StudioStep, string> = {
  0: 'Looks good, start',
  1: 'Next: choose pages and sections',
  2: 'Next: check and save',
  3: 'Save & Stamp Design',
};

export const COACH_DEFAULTS: Record<StudioStep, string> = {
  0: 'We prepared this from your request. Review or adjust before starting.',
  1: 'Step 1 of 3. Pick a look, then make it yours.',
  2: 'Step 2 of 3. Click any section to change it.',
  3: 'Step 3 of 3. Check everything, then save.',
};

export const COACH_MESSAGES = {
  lookChanged: (name: string) =>
    `Look changed to ${name}. You can undo with the arrow at the top.`,
  colourChanged: (hex: string) =>
    `Main colour changed to ${hex}. Use the undo arrow to go back.`,
  fontsChanged: (name: string) =>
    `Fonts changed to ${name}. Use the undo arrow to go back.`,
  textSizeChanged: (label: string) =>
    `Text size changed to ${label}.`,
  cornersChanged: (label: string) =>
    `Corners changed to ${label}.`,
  blendChanged: (name: string | null) =>
    name ? `Colour blend changed to ${name}.` : 'Colour blend turned off.',
  sectionAdded: (name: string) =>
    `Added ${name}. Change its text in the card.`,
  sectionUpdated: (name: string) =>
    `${name} text updated. Use the undo arrow to go back.`,
  sectionMoved: (name: string, dir: 'up' | 'down', pos: number, total: number) =>
    `${name} moved ${dir}. Position ${pos} of ${total}.`,
  sectionRemoved: (name: string) =>
    `${name} removed. Use Undo to bring it back.`,
  sectionDuplicated: (name: string) =>
    `${name} duplicated.`,
  allPagesUpdated: (name: string) =>
    `Updated ${name} across all pages.`,
  saved: 'Design saved to your brief.',
  undid: 'Undid the last change.',
  redid: 'Redid the last change.',
  reset: 'Started over from your answers.',
} as const;

export interface FriendlyBlockCopy {
  name: string;
  description: string;
  layouts: Record<string, string>;
}

export const FRIENDLY_BLOCKS: Record<BlockType, FriendlyBlockCopy> = {
  header: {
    name: 'Top menu',
    description: 'Visitors use it to move around your site.',
    layouts: {
      simple: 'Simple',
      centered: 'Centered',
      withButton: 'With a button',
    },
  },
  hero: {
    name: 'Big opening area',
    description: 'The first thing visitors see.',
    layouts: {
      textOnly: 'Text only',
      centered: 'Centered',
      imageRight: 'Image on the right',
      imageLeft: 'Image on the left',
    },
  },
  text: {
    name: 'Text section',
    description: 'A heading and a paragraph.',
    layouts: {
      single: 'One column',
      twoColumn: 'Two columns',
    },
  },
  features: {
    name: 'Highlights',
    description: 'A few points you want people to notice.',
    layouts: {
      cards: 'Cards',
      list: 'List',
      numbered: 'Numbered',
    },
  },
  contactForm: {
    name: 'Contact form',
    description: 'Visitors write to you here.',
    layouts: {
      basic: 'Basic',
      detailed: 'Detailed',
    },
  },
  loginForm: {
    name: 'Sign-in form',
    description: 'Visitors sign in here.',
    layouts: {
      card: 'Card',
      split: 'Split',
    },
  },
  registerForm: {
    name: 'Sign-up form',
    description: 'Visitors create an account here.',
    layouts: {
      card: 'Card',
      split: 'Split',
    },
  },
  newsletter: {
    name: 'Email sign-up',
    description: 'Visitors subscribe to updates.',
    layouts: {
      default: 'Standard',
    },
  },
  ctaBanner: {
    name: 'Call-to-action banner',
    description: 'A focused strip inviting visitors to act.',
    layouts: {
      default: 'Standard',
    },
  },
  gallery: {
    name: 'Picture gallery',
    description: 'A grid of placeholder image frames.',
    layouts: {
      grid3: 'Three across',
      grid4: 'Four across',
    },
  },
  blogList: {
    name: 'Blog posts',
    description: 'A preview of recent articles.',
    layouts: {
      cards: 'Cards',
      list: 'List',
    },
  },
  shopGrid: {
    name: 'Shop',
    description: 'A grid of products with a button.',
    layouts: {
      grid3: 'Three across',
      grid4: 'Four across',
    },
  },
  footer: {
    name: 'Bottom of page',
    description: 'Closing band at the bottom.',
    layouts: {
      simple: 'Simple',
      columns: 'Columns',
    },
  },
  aboutBio: {
    name: 'About us',
    description: 'Share your story beside a picture.',
    layouts: {
      pictureLeft: 'Picture left',
      pictureRight: 'Picture right',
    },
  },
  cardGrid: {
    name: 'Highlights / Services',
    description: 'A grid of cards for services or highlights.',
    layouts: {
      highlights: 'Highlights',
      services: 'Services',
      withPrice: 'With price',
    },
  },
  steps: {
    name: 'How it works',
    description: 'Show steps in order or as a timeline.',
    layouts: {
      numbered: 'Numbered',
      timeline: 'Timeline',
    },
  },
  stats: {
    name: 'Numbers',
    description: 'Highlight three or four key figures.',
    layouts: {
      three: 'Three figures',
      four: 'Four figures',
    },
  },
  testimonials: {
    name: 'Reviews',
    description: 'Customer quotes in cards or a single spotlight.',
    layouts: {
      cards: 'Cards',
      quote: 'Single quote',
    },
  },
  faq: {
    name: 'Questions and answers',
    description: 'Expandable questions and answers.',
    layouts: {
      accordion: 'Accordion',
    },
  },
  team: {
    name: 'Our team',
    description: 'Introduce the people behind your site.',
    layouts: {
      grid: 'Grid',
      list: 'List',
    },
  },
  logoStrip: {
    name: 'Logos strip',
    description: 'Display partner or client logos.',
    layouts: {
      boxes: 'Boxes',
      images: 'Images',
    },
  },
  menuList: {
    name: 'Menu or price list',
    description: 'List dishes, drinks, or services with prices.',
    layouts: {
      twoColumns: 'Two columns',
      withPhotos: 'With photos',
      priceList: 'Price list',
    },
  },
  openingHours: {
    name: 'Opening hours',
    description: 'Show when you are open each day.',
    layouts: {
      table: 'Table',
      compact: 'Compact',
    },
  },
  mapLocation: {
    name: 'Map and address',
    description: 'Show your street address and a map placeholder.',
    layouts: {
      default: 'Standard',
    },
  },
  pricingTable: {
    name: 'Pricing plans',
    description: 'Compare 2 to 4 plans with prices.',
    layouts: {
      plans: 'Plans',
      toggle: 'Monthly / yearly toggle',
    },
  },
  bookingForm: {
    name: 'Booking form',
    description: 'Let visitors request an appointment or table.',
    layouts: {
      appointment: 'Appointment',
      tableReservation: 'Table reservation',
      enquiry: 'Enquiry',
    },
  },
  videoSection: {
    name: 'Video',
    description: 'A placeholder frame for a video.',
    layouts: {
      placeholder: 'Placeholder',
    },
  },
  announcementBar: {
    name: 'Notice strip',
    description: 'A slim strip at the top for an important note.',
    layouts: {
      default: 'Standard',
    },
  },
  productDetail: {
    name: 'Product page',
    description: 'Showcase one product with price and button.',
    layouts: {
      default: 'Standard',
    },
  },
  cart: {
    name: 'Shopping cart',
    description: 'A demo cart table with totals.',
    layouts: {
      default: 'Standard',
    },
  },
  checkoutForm: {
    name: 'Checkout and payment',
    description: 'Demo checkout and payment layout (no real payment).',
    layouts: {
      onePage: 'One page',
      steps: 'Steps',
    },
  },
  orderConfirmation: {
    name: 'Order confirmed',
    description: 'Demo order confirmation summary.',
    layouts: {
      summary: 'Summary',
      nextSteps: 'Next steps',
    },
  },
};

export const PICKER_GROUPS: ReadonlyArray<{
  label: string;
  types: readonly BlockType[];
}> = [
  { label: 'Top and bottom', types: ['header', 'announcementBar', 'footer'] },
  {
    label: 'Content',
    types: [
      'hero',
      'text',
      'aboutBio',
      'cardGrid',
      'features',
      'steps',
      'stats',
      'ctaBanner',
      'blogList',
    ],
  },
  { label: 'Pictures', types: ['gallery', 'videoSection'] },
  {
    label: 'Information',
    types: ['menuList', 'openingHours', 'mapLocation', 'pricingTable', 'faq'],
  },
  {
    label: 'People and trust',
    types: ['testimonials', 'team', 'logoStrip'],
  },
  {
    label: 'Forms',
    types: ['contactForm', 'bookingForm', 'newsletter'],
  },
  {
    label: 'Shop and payment',
    types: [
      'shopGrid',
      'productDetail',
      'cart',
      'checkoutForm',
      'orderConfirmation',
      'loginForm',
      'registerForm',
    ],
  },
];

export const TOUR_STORAGE_KEY = 'rhea-studio-tour-v1';

export const TOUR_STOPS = [
  {
    id: 'look',
    targetSelector: '[data-tour-target="looks"]',
    text: 'We prepared this page from your answers. Pick a look to begin.',
  },
  {
    id: 'section',
    targetSelector: '[data-tour-target="section"]',
    text: 'Click any section to change it.',
  },
  {
    id: 'save',
    targetSelector: '[data-tour-target="save"]',
    text: 'When you are happy, save. Your designer will see it.',
  },
] as const;

export const EMPTY_COPY = {
  noSections: 'This page has no sections yet.',
  addSection: '+ Add a section',
  addSectionHere: '+ Add a section here',
  tryingBanner:
    'Try-it mode: Click buttons, menu links, and actions as your visitors will.',
  nothingToFix: 'Nothing to fix. Looks good.',
  socketPrefix: 'You have not decided on',
  socketSuffix: 'yet.',
  notDecidedYet: 'Not decided yet',
} as const;

export const BANNED_DEFAULT_UI_WORDS = [
  'token',
  'scale ratio',
  'tracking',
  'density',
  'gradient stops',
  'radius',
  'socket',
  'variant',
  'props',
] as const;
