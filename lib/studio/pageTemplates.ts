import type { BlockType } from './schema';

export type PageTemplateCategory = 'Core' | 'Business' | 'Media' | 'Shop' | 'Account';

export interface PageTemplate {
  id: string;
  name: string;
  category: PageTemplateCategory;
  description: string;
  sections: BlockType[];
}

export const PAGE_TEMPLATE_CATEGORIES: readonly PageTemplateCategory[] = [
  'Core',
  'Business',
  'Media',
  'Shop',
  'Account',
];

export const PAGE_TEMPLATES: readonly PageTemplate[] = [
  {
    id: 'blank',
    name: 'Blank page',
    category: 'Core',
    description: 'Header, footer, and room to build from scratch.',
    sections: ['header', 'footer'],
  },
  {
    id: 'about',
    name: 'About',
    category: 'Core',
    description: 'Your story and the people behind it.',
    sections: ['header', 'aboutBio', 'team', 'footer'],
  },
  {
    id: 'contact',
    name: 'Contact',
    category: 'Core',
    description: 'Message form, opening hours, and location map.',
    sections: ['header', 'contactForm', 'openingHours', 'mapLocation', 'footer'],
  },
  {
    id: 'faq',
    name: 'FAQ',
    category: 'Core',
    description: 'Common questions and a clear next step.',
    sections: ['header', 'faq', 'ctaBanner', 'footer'],
  },
  {
    id: 'services',
    name: 'Services',
    category: 'Business',
    description: 'Highlight cards, pricing tiers, and client quotes.',
    sections: ['header', 'cardGrid', 'pricingTable', 'testimonials', 'footer'],
  },
  {
    id: 'menu',
    name: 'Menu',
    category: 'Business',
    description: 'Structured menu list with opening hours.',
    sections: ['header', 'menuList', 'openingHours', 'footer'],
  },
  {
    id: 'booking',
    name: 'Booking',
    category: 'Business',
    description: 'Appointment request form and key answers.',
    sections: ['header', 'bookingForm', 'faq', 'footer'],
  },
  {
    id: 'gallery',
    name: 'Gallery',
    category: 'Media',
    description: 'Image grid paired with customer testimonials.',
    sections: ['header', 'gallery', 'testimonials', 'footer'],
  },
  {
    id: 'blog',
    name: 'Blog',
    category: 'Media',
    description: 'Recent posts and newsletter signup.',
    sections: ['header', 'blogList', 'newsletter', 'footer'],
  },
  {
    id: 'shop',
    name: 'Shop',
    category: 'Shop',
    description: 'Product catalogue grid.',
    sections: ['header', 'shopGrid', 'footer'],
  },
  {
    id: 'cart',
    name: 'Cart',
    category: 'Shop',
    description: 'Shopping bag summary before checkout.',
    sections: ['header', 'cart', 'footer'],
  },
  {
    id: 'checkout',
    name: 'Checkout',
    category: 'Shop',
    description: 'Demo-only checkout layout (no real payments).',
    sections: ['header', 'checkoutForm', 'footer'],
  },
  {
    id: 'order_confirmed',
    name: 'Order confirmed',
    category: 'Shop',
    description: 'Demo-only confirmation receipt page.',
    sections: ['header', 'orderConfirmation', 'footer'],
  },
  {
    id: 'sign_in',
    name: 'Sign in',
    category: 'Account',
    description: 'Demo-only member sign-in page.',
    sections: ['header', 'loginForm', 'footer'],
  },
  {
    id: 'sign_up',
    name: 'Sign up',
    category: 'Account',
    description: 'Demo-only account creation page.',
    sections: ['header', 'registerForm', 'footer'],
  },
];
