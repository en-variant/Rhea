import { z } from 'zod';

/** Strip ASCII control characters and trim surrounding whitespace. */
export function cleanText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
}

/** Strip control characters, collapse internal whitespace, and trim. */
export function cleanName(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
}

function textProp(min: number, max: number) {
  return z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(min).max(max));
}

function nameProp(min: number, max: number) {
  return z
    .string()
    .transform(cleanName)
    .pipe(z.string().min(min).max(max));
}

/** Normalize '#RGB' or '#RRGGBB' to uppercase '#RRGGBB'; return null if invalid. */
export function normalizeHex(value: string): string | null {
  const short = /^#([0-9a-fA-F]{3})$/.exec(value);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const full = /^#([0-9a-fA-F]{6})$/.exec(value);
  if (full) {
    return `#${full[1].toUpperCase()}`;
  }
  return null;
}

export const HexColorSchema = z.string().transform((value, ctx) => {
  const normalized = normalizeHex(value);
  if (!normalized) {
    ctx.addIssue({
      code: 'custom',
      message: `Invalid hex colour "${value}". Expected #RGB or #RRGGBB.`,
    });
    return z.NEVER;
  }
  return normalized;
});

export const FONT_IDS = [
  'fraunces',
  'playfair',
  'dmSerif',
  'poppins',
  'montserrat',
  'spaceGrotesk',
  'dmSans',
  'inter',
  'sourceSans3',
  'lora',
  'systemSans',
  'systemSerif',
] as const;

export const FontIdSchema = z.enum(FONT_IDS);
export type FontId = z.infer<typeof FontIdSchema>;

export const ColorsSchema = z
  .object({
    primary: HexColorSchema,
    secondary: HexColorSchema,
    accent: HexColorSchema,
    background: HexColorSchema,
    surface: HexColorSchema,
    text: HexColorSchema,
    muted: HexColorSchema,
    border: HexColorSchema,
  })
  .strict();

export const GradientStopSchema = z
  .object({
    color: HexColorSchema,
    pos: z.number().int().min(0).max(100),
  })
  .strict();

export const GradientUsedOnSchema = z.enum([
  'hero',
  'primaryButton',
  'header',
  'ctaBanner',
]);

export const GradientSchema = z
  .object({
    enabled: z.boolean(),
    kind: z.enum(['linear', 'radial']),
    angle: z
      .number()
      .int()
      .min(0)
      .max(360)
      .refine((n) => n % 5 === 0, 'Gradient angle must be a multiple of 5.'),
    stops: z
      .array(GradientStopSchema)
      .min(2)
      .max(3)
      .refine(
        (stops) => stops.every((s, i) => i === 0 || s.pos > stops[i - 1].pos),
        'Gradient stops must be sorted ascending with distinct positions.',
      ),
    usedOn: z
      .array(GradientUsedOnSchema)
      .refine(
        (items) => new Set(items).size === items.length,
        'Gradient usedOn entries must not contain duplicates.',
      ),
  })
  .strict();

export const TypographySchema = z
  .object({
    headingFont: FontIdSchema,
    bodyFont: FontIdSchema,
    baseSize: z.number().int().min(14).max(20),
    scaleRatio: z.union([
      z.literal(1.125),
      z.literal(1.2),
      z.literal(1.25),
      z.literal(1.333),
    ]),
    headingWeight: z.union([
      z.literal(500),
      z.literal(600),
      z.literal(700),
      z.literal(800),
    ]),
    lineHeight: z.union([z.literal(1.4), z.literal(1.5), z.literal(1.6)]),
    headingTracking: z.enum(['tight', 'normal']),
  })
  .strict();

export const ShapeSchema = z
  .object({
    radius: z.union([
      z.literal(0),
      z.literal(4),
      z.literal(8),
      z.literal(12),
      z.literal(16),
      z.literal(24),
      z.literal(999),
    ]),
    borderWidth: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    shadow: z.enum(['none', 'soft', 'medium']),
    density: z.enum(['tight', 'normal', 'airy']),
  })
  .strict();

export const ButtonsSchema = z
  .object({
    style: z.enum(['solid', 'outline', 'soft']),
    size: z.enum(['sm', 'md', 'lg']),
    uppercase: z.boolean(),
    hover: z.enum(['darken', 'lift', 'none']),
  })
  .strict();

export const InputsSchema = z
  .object({
    style: z.enum(['outlined', 'filled', 'underlined']),
    size: z.enum(['md', 'lg']),
  })
  .strict();

export const LayoutSchema = z
  .object({
    headerStyle: z.enum(['plain', 'solid', 'transparent']),
    headerSticky: z.boolean(),
    maxWidth: z.union([z.literal(960), z.literal(1120), z.literal(1280)]),
    footerColumns: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  })
  .strict();

export const ColourHarmonySchema = z.enum(['calm', 'lively', 'balanced']);
export type ColourHarmonyId = z.infer<typeof ColourHarmonySchema>;

export const ColourSchemeSchema = z.enum(['light', 'dark']);
export type ColourSchemeId = z.infer<typeof ColourSchemeSchema>;

export const ColorRoleSchema = z.enum([
  'primary',
  'secondary',
  'accent',
  'background',
  'surface',
  'text',
  'muted',
  'border',
]);
export type ColorRole = z.infer<typeof ColorRoleSchema>;

export const TokensSchema = z
  .object({
    colors: ColorsSchema,
    gradient: GradientSchema,
    typography: TypographySchema,
    shape: ShapeSchema,
    buttons: ButtonsSchema,
    inputs: InputsSchema,
    layout: LayoutSchema,
    harmony: ColourHarmonySchema.optional(),
    scheme: ColourSchemeSchema.optional(),
    manual: z.array(ColorRoleSchema).max(8).optional(),
    link: z
      .object({
        gradient: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict();

export const BLOCK_TYPES = [
  'header',
  'hero',
  'text',
  'features',
  'contactForm',
  'loginForm',
  'footer',
  'registerForm',
  'newsletter',
  'ctaBanner',
  'gallery',
  'blogList',
  'shopGrid',
  'aboutBio',
  'cardGrid',
  'steps',
  'stats',
  'testimonials',
  'faq',
  'team',
  'logoStrip',
  'menuList',
  'openingHours',
  'mapLocation',
  'pricingTable',
  'bookingForm',
  'videoSection',
  'announcementBar',
  'productDetail',
  'cart',
  'checkoutForm',
  'orderConfirmation',
] as const;

export const BlockTypeSchema = z.enum(BLOCK_TYPES);
export type BlockType = z.infer<typeof BlockTypeSchema>;

export const BlockBackgroundSchema = z.enum([
  'default',
  'surface',
  'primary',
  'gradient',
]);

export const BlockSpacingSchema = z.enum(['inherit', 'tight', 'airy']);

const CommonBlockPropsShape = {
  background: BlockBackgroundSchema.default('default'),
  spacing: BlockSpacingSchema.default('inherit'),
};

export const ContactFieldSchema = z.enum([
  'name',
  'email',
  'phone',
  'service',
  'budget',
  'message',
]);
export type ContactField = z.infer<typeof ContactFieldSchema>;

export const RegisterFieldSchema = z.enum([
  'name',
  'email',
  'password',
  'confirmPassword',
  'phone',
]);
export type RegisterField = z.infer<typeof RegisterFieldSchema>;

const BaseBlockFields = {
  id: z.string().regex(/^b_[a-z0-9]{8}$/, 'Block id must match b_xxxxxxxx.'),
  fromTopicId: z.string().min(1).optional(),
  starter: z.boolean().optional(),
  touched: z.boolean().optional(),
  planLevel: z.enum(['starter', 'explicit', 'answered', 'suggested']).optional(),
  planReason: z.string().max(180).optional(),
};

export const HeaderBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('header'),
    variant: z.enum(['simple', 'centered', 'withButton']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        siteName: textProp(0, 30),
        navStyle: z.enum(['links', 'dropdown']),
        ctaLabel: textProp(1, 20).optional(),
      })
      .strict(),
  })
  .strict()
  .superRefine((block, ctx) => {
    if (block.variant === 'withButton' && !block.props.ctaLabel) {
      ctx.addIssue({
        code: 'custom',
        path: ['props', 'ctaLabel'],
        message: 'ctaLabel is required for header variant "withButton".',
      });
    }
  });

export const HeroBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('hero'),
    variant: z.enum(['textOnly', 'centered', 'imageRight', 'imageLeft']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        headline: textProp(0, 80),
        subtext: textProp(0, 200),
        primaryLabel: textProp(0, 24),
        secondaryLabel: textProp(0, 24),
        imageRatio: z.enum(['4:3', '1:1', '16:9']).optional(),
      })
      .strict(),
  })
  .strict();

export const TextBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('text'),
    variant: z.enum(['single', 'twoColumn']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        body: textProp(0, 600),
        align: z.enum(['left', 'center']),
      })
      .strict(),
  })
  .strict();

export const FeatureItemSchema = z
  .object({
    title: textProp(1, 30),
    text: textProp(0, 100),
  })
  .strict();

export const FeaturesBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('features'),
    variant: z.enum(['cards', 'list', 'numbered']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z.array(FeatureItemSchema).min(2).max(6),
      })
      .strict(),
  })
  .strict();

export const ContactFormBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('contactForm'),
    variant: z.enum(['basic', 'detailed']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        fields: z
          .array(ContactFieldSchema)
          .min(3)
          .max(6)
          .refine(
            (arr) => new Set(arr).size === arr.length,
            'Contact form fields must not contain duplicates.',
          ),
        submitLabel: textProp(1, 20),
      })
      .strict(),
  })
  .strict()
  .superRefine((block, ctx) => {
    const fields = block.props.fields;
    if (block.variant === 'basic') {
      const expected = ['name', 'email', 'message'];
      if (
        fields.length !== expected.length ||
        expected.some((f, i) => fields[i] !== f)
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['props', 'fields'],
          message: 'Basic contactForm fields must be exactly name, email, message.',
        });
      }
    } else {
      if (!fields.includes('email') || !fields.includes('message')) {
        ctx.addIssue({
          code: 'custom',
          path: ['props', 'fields'],
          message: 'Detailed contactForm must include email and message.',
        });
      }
    }
  });

export const LoginFormBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('loginForm'),
    variant: z.enum(['card', 'split']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 40),
        showRemember: z.boolean(),
        showForgot: z.boolean(),
        submitLabel: textProp(1, 20),
        altLabel: textProp(0, 30),
      })
      .strict(),
  })
  .strict();

export const FooterBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('footer'),
    variant: z.enum(['simple', 'columns']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        siteName: textProp(0, 30),
        copyright: textProp(0, 60),
      })
      .strict(),
  })
  .strict();

export const RegisterFormBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('registerForm'),
    variant: z.enum(['card', 'split']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 40),
        fields: z
          .array(RegisterFieldSchema)
          .min(2)
          .max(5)
          .refine(
            (arr) => new Set(arr).size === arr.length,
            'Register form fields must not contain duplicates.',
          )
          .refine(
            (arr) => arr.includes('email') && arr.includes('password'),
            'Register form must include email and password.',
          ),
        showTerms: z.boolean(),
        submitLabel: textProp(1, 20),
      })
      .strict(),
  })
  .strict();

export const NewsletterBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('newsletter'),
    variant: z.literal('default'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        buttonLabel: textProp(1, 20),
      })
      .strict(),
  })
  .strict();

export const CtaBannerBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('ctaBanner'),
    variant: z.literal('default'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 80),
        subtext: textProp(0, 160),
        buttonLabel: textProp(0, 24),
      })
      .strict(),
  })
  .strict();

export const GalleryBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('gallery'),
    variant: z.enum(['grid3', 'grid4']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        count: z.number().int().min(3).max(12),
        ratio: z.enum(['1:1', '4:3', '16:9']),
      })
      .strict(),
  })
  .strict();

export const BlogListBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('blogList'),
    variant: z.enum(['cards', 'list']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        count: z.number().int().min(2).max(6),
      })
      .strict(),
  })
  .strict();

export const ShopGridBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('shopGrid'),
    variant: z.enum(['grid3', 'grid4']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        count: z.number().int().min(3).max(8),
        buttonLabel: textProp(0, 24),
      })
      .strict(),
  })
  .strict();

export const AboutBioBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('aboutBio'),
    variant: z.enum(['pictureLeft', 'pictureRight']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        body: textProp(0, 400),
      })
      .strict(),
  })
  .strict();

export const CardGridBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('cardGrid'),
    variant: z.enum(['highlights', 'services', 'withPrice']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        columns: z.number().int().min(2).max(4),
        items: z
          .array(
            z
              .object({
                title: textProp(1, 40),
                text: textProp(0, 120),
                price: textProp(0, 20).optional(),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const StepsBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('steps'),
    variant: z.enum(['numbered', 'timeline']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z
          .array(
            z
              .object({
                title: textProp(1, 40),
                text: textProp(0, 120),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const StatsBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('stats'),
    variant: z.enum(['three', 'four']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z
          .array(
            z
              .object({
                value: textProp(1, 20),
                label: textProp(1, 40),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const TestimonialsBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('testimonials'),
    variant: z.enum(['cards', 'quote']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z
          .array(
            z
              .object({
                quote: textProp(1, 200),
                author: textProp(1, 40),
                role: textProp(0, 40).optional(),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const FaqBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('faq'),
    variant: z.literal('accordion'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z
          .array(
            z
              .object({
                question: textProp(1, 100),
                answer: textProp(1, 300),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const TeamBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('team'),
    variant: z.enum(['grid', 'list']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z
          .array(
            z
              .object({
                name: textProp(1, 40),
                role: textProp(1, 40),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const LogoStripBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('logoStrip'),
    variant: z.enum(['boxes', 'images']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z.array(textProp(1, 30)).min(1).max(12),
      })
      .strict(),
  })
  .strict();

export const MenuListBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('menuList'),
    variant: z.enum(['twoColumns', 'withPhotos', 'priceList']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        currency: textProp(1, 4),
        items: z
          .array(
            z
              .object({
                name: textProp(1, 40),
                description: textProp(0, 100),
                price: textProp(1, 16),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const OpeningHoursBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('openingHours'),
    variant: z.enum(['table', 'compact']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        items: z
          .array(
            z
              .object({
                day: textProp(1, 24),
                hours: textProp(1, 32),
              })
              .strict(),
          )
          .min(1)
          .max(12),
      })
      .strict(),
  })
  .strict();

export const MapLocationBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('mapLocation'),
    variant: z.literal('default'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        address: textProp(1, 120),
        note: textProp(0, 80),
      })
      .strict(),
  })
  .strict();

export const PricingTableBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('pricingTable'),
    variant: z.enum(['plans', 'toggle']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        currency: textProp(1, 4),
        items: z
          .array(
            z
              .object({
                name: textProp(1, 30),
                price: textProp(1, 20),
                description: textProp(0, 100),
                buttonLabel: textProp(1, 20),
              })
              .strict(),
          )
          .min(2)
          .max(4),
      })
      .strict(),
  })
  .strict();

export const BookingFormBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('bookingForm'),
    variant: z.enum(['appointment', 'tableReservation', 'enquiry']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        submitLabel: textProp(1, 24),
      })
      .strict(),
  })
  .strict();

export const VideoSectionBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('videoSection'),
    variant: z.literal('placeholder'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        caption: textProp(0, 120),
      })
      .strict(),
  })
  .strict();

export const AnnouncementBarBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('announcementBar'),
    variant: z.literal('default'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        text: textProp(1, 100),
        linkLabel: textProp(0, 24),
      })
      .strict(),
  })
  .strict();

export const ProductDetailBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('productDetail'),
    variant: z.literal('default'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        title: textProp(1, 60),
        price: textProp(1, 20),
        description: textProp(0, 240),
        buttonLabel: textProp(1, 24),
      })
      .strict(),
  })
  .strict();

export const CartBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('cart'),
    variant: z.literal('default'),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        currency: textProp(1, 4),
        buttonLabel: textProp(1, 24),
      })
      .strict(),
  })
  .strict();

export const CheckoutFormBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('checkoutForm'),
    variant: z.enum(['onePage', 'steps']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        currency: textProp(1, 4),
        paymentMethods: z.array(textProp(1, 30)).min(1).max(6),
        submitLabel: textProp(1, 24),
      })
      .strict(),
  })
  .strict();

export const OrderConfirmationBlockSchema = z
  .object({
    ...BaseBlockFields,
    type: z.literal('orderConfirmation'),
    variant: z.enum(['summary', 'nextSteps']),
    props: z
      .object({
        ...CommonBlockPropsShape,
        heading: textProp(0, 60),
        message: textProp(0, 160),
        currency: textProp(1, 4),
      })
      .strict(),
  })
  .strict();

export const BlockSchema = z.discriminatedUnion('type', [
  HeaderBlockSchema,
  HeroBlockSchema,
  TextBlockSchema,
  FeaturesBlockSchema,
  ContactFormBlockSchema,
  LoginFormBlockSchema,
  FooterBlockSchema,
  RegisterFormBlockSchema,
  NewsletterBlockSchema,
  CtaBannerBlockSchema,
  GalleryBlockSchema,
  BlogListBlockSchema,
  ShopGridBlockSchema,
  AboutBioBlockSchema,
  CardGridBlockSchema,
  StepsBlockSchema,
  StatsBlockSchema,
  TestimonialsBlockSchema,
  FaqBlockSchema,
  TeamBlockSchema,
  LogoStripBlockSchema,
  MenuListBlockSchema,
  OpeningHoursBlockSchema,
  MapLocationBlockSchema,
  PricingTableBlockSchema,
  BookingFormBlockSchema,
  VideoSectionBlockSchema,
  AnnouncementBarBlockSchema,
  ProductDetailBlockSchema,
  CartBlockSchema,
  CheckoutFormBlockSchema,
  OrderConfirmationBlockSchema,
]);

export const PageSchema = z
  .object({
    id: z.string().regex(/^p_[a-z0-9]{8}$/, 'Page id must match p_xxxxxxxx.'),
    name: nameProp(1, 24),
    blocks: z.array(BlockSchema).max(24),
  })
  .strict()
  .superRefine((page, ctx) => {
    const counts: Partial<Record<BlockType, number>> = {};
    page.blocks.forEach((block, index) => {
      counts[block.type] = (counts[block.type] ?? 0) + 1;
      if (block.type === 'header' && index !== 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks', index],
          message: 'Header must be the first block on the page.',
        });
      }
      if (block.type === 'footer' && index !== page.blocks.length - 1) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks', index],
          message: 'Footer must be the last block on the page.',
        });
      }
    });

    for (const [type, count] of Object.entries(counts) as [BlockType, number][]) {
      const max = type === 'header' || type === 'hero' || type === 'footer' ? 1 : 6;
      if (count > max) {
        ctx.addIssue({
          code: 'custom',
          path: ['blocks'],
          message: `Too many "${type}" blocks on page (max ${max}).`,
        });
      }
    }
  });

export const SocketSchema = z
  .object({
    id: z.string().regex(/^s_[a-z0-9]{8}$/, 'Socket id must match s_xxxxxxxx.'),
    topicId: z.string().min(1),
    label: textProp(1, 40),
    accepts: z.array(BlockTypeSchema).min(1),
    pageId: z.string().regex(/^p_[a-z0-9]{8}$/, 'Socket pageId must match p_xxxxxxxx.'),
    afterBlockId: z
      .string()
      .regex(/^b_[a-z0-9]{8}$/, 'Socket afterBlockId must match b_xxxxxxxx.')
      .nullable(),
  })
  .strict();

export const TouchedSchema = z
  .object({
    colors: z.boolean(),
    gradient: z.boolean(),
    typography: z.boolean(),
    shape: z.boolean(),
    buttons: z.boolean(),
    inputs: z.boolean(),
    layout: z.boolean(),
  })
  .strict();

export const SeedMetaSchema = z
  .object({
    hash: z.string(),
    at: z.string(),
    notes: z.array(textProp(0, 140)).max(30),
  })
  .strict();

export const HarmonySchema = z.enum(['mono', 'analogous', 'complement', 'triad']);
export const SchemeSchema = z.enum(['light', 'soft', 'dark']);
export const MainSourceSchema = z.enum(['look', 'plan', 'client']);

export const DerivedTokenKeySchema = z.enum([
  'primary',
  'onPrimary',
  'secondary',
  'onSecondary',
  'accent',
  'onAccent',
  'bg',
  'surface',
  'text',
  'textMuted',
  'border',
  'heroFrom',
  'heroTo',
  'onHero',
  'link',
  'footerBg',
  'onFooter',
  'focus',
]);

export const ManualOverrideSchema = z
  .object({
    token: DerivedTokenKeySchema,
    hex: HexColorSchema,
  })
  .strict();

export const ColorSystemSchema = z
  .object({
    look: z
      .enum(['cleanMinimal', 'boldExpressive', 'warmFriendly', 'calmProfessional'])
      .default('cleanMinimal'),
    mainSource: MainSourceSchema.default('look'),
    harmony: HarmonySchema.default('mono'),
    scheme: SchemeSchema.default('light'),
    manual: z.array(ManualOverrideSchema).max(20).default([]),
    linkGradient: z.boolean().default(true),
  })
  .strict();

const DesignDocBaseFields = {
  seed: SeedMetaSchema,
  tokens: TokensSchema,
  touched: TouchedSchema,
  pages: z.array(PageSchema).min(1).max(12),
  activePageId: z.string(),
  sockets: z.array(SocketSchema).max(20),
  ignoredMismatches: z
    .array(z.string().regex(/^[^:]+:[^:]+$/, 'Ignored mismatch must be "topicId:kind".'))
    .max(20),
  savedAt: z.string().optional(),
};

const DesignDocV1Schema = z
  .object({
    v: z.literal(1),
    ...DesignDocBaseFields,
  })
  .strict();

export const PhotoRefSchema = z
  .object({
    id: z.string().min(1).max(60),
    slotId: z.string().min(1).max(80),
    rawUrl: z
      .string()
      .url()
      .max(500)
      .refine((u) => {
        try {
          const parsed = new URL(u);
          return (
            parsed.protocol === 'https:' &&
            (parsed.hostname === 'images.unsplash.com' ||
              parsed.hostname === 'plus.unsplash.com')
          );
        } catch {
          return false;
        }
      }, 'rawUrl must use images.unsplash.com over https.'),
    alt: z.string().max(200),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    color: z.string().max(20),
    credit: z
      .object({
        name: z.string().min(1).max(100),
        profileUrl: z
          .string()
          .url()
          .max(500)
          .refine((u) => {
            try {
              const p = new URL(u);
              return p.protocol === 'https:' && p.hostname.endsWith('unsplash.com');
            } catch {
              return false;
            }
          }, 'profileUrl must be an unsplash.com URL.'),
        photoUrl: z
          .string()
          .url()
          .max(500)
          .refine((u) => {
            try {
              const p = new URL(u);
              return p.protocol === 'https:' && p.hostname.endsWith('unsplash.com');
            } catch {
              return false;
            }
          }, 'photoUrl must be an unsplash.com URL.'),
      })
      .strict(),
    downloadLocation: z.string().url().max(500).optional(),
    tracked: z.boolean().optional(),
  })
  .strict();

export const DesignDocSchema = z
  .object({
    v: z.literal(2),
    ...DesignDocBaseFields,
    colorSystem: ColorSystemSchema.optional(),
    plan: z.unknown().nullable().optional(),
    photos: z.array(PhotoRefSchema).max(40).optional(),
    includeReferencePhotos: z.boolean().optional(),
  })
  .strict()
  .superRefine((doc, ctx) => {
    const pageIds = new Set(doc.pages.map((p) => p.id));
    if (!pageIds.has(doc.activePageId)) {
      ctx.addIssue({
        code: 'custom',
        path: ['activePageId'],
        message: 'activePageId must match an existing page id.',
      });
    }
    doc.sockets.forEach((socket, i) => {
      if (!pageIds.has(socket.pageId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['sockets', i, 'pageId'],
          message: `Socket pageId "${socket.pageId}" does not exist.`,
        });
      }
    });
    if (!doc.tokens.gradient.enabled) {
      doc.pages.forEach((page, pi) => {
        page.blocks.forEach((block, bi) => {
          if (block.props.background === 'gradient') {
            ctx.addIssue({
              code: 'custom',
              path: ['pages', pi, 'blocks', bi, 'props', 'background'],
              message: 'Gradient background is only valid when gradient is enabled.',
            });
          }
        });
      });
    }
  });

export type Colors = z.infer<typeof ColorsSchema>;
export type GradientStop = z.infer<typeof GradientStopSchema>;
export type GradientUsedOn = z.infer<typeof GradientUsedOnSchema>;
export type Gradient = z.infer<typeof GradientSchema>;
export type Typography = z.infer<typeof TypographySchema>;
export type Shape = z.infer<typeof ShapeSchema>;
export type Buttons = z.infer<typeof ButtonsSchema>;
export type Inputs = z.infer<typeof InputsSchema>;
export type Layout = z.infer<typeof LayoutSchema>;
export type Tokens = z.infer<typeof TokensSchema>;
export type BlockBackground = z.infer<typeof BlockBackgroundSchema>;
export type BlockSpacing = z.infer<typeof BlockSpacingSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type HeaderBlock = z.infer<typeof HeaderBlockSchema>;
export type HeroBlock = z.infer<typeof HeroBlockSchema>;
export type TextBlock = z.infer<typeof TextBlockSchema>;
export type FeaturesBlock = z.infer<typeof FeaturesBlockSchema>;
export type ContactFormBlock = z.infer<typeof ContactFormBlockSchema>;
export type LoginFormBlock = z.infer<typeof LoginFormBlockSchema>;
export type FooterBlock = z.infer<typeof FooterBlockSchema>;
export type RegisterFormBlock = z.infer<typeof RegisterFormBlockSchema>;
export type NewsletterBlock = z.infer<typeof NewsletterBlockSchema>;
export type CtaBannerBlock = z.infer<typeof CtaBannerBlockSchema>;
export type GalleryBlock = z.infer<typeof GalleryBlockSchema>;
export type BlogListBlock = z.infer<typeof BlogListBlockSchema>;
export type ShopGridBlock = z.infer<typeof ShopGridBlockSchema>;
export type AboutBioBlock = z.infer<typeof AboutBioBlockSchema>;
export type CardGridBlock = z.infer<typeof CardGridBlockSchema>;
export type StepsBlock = z.infer<typeof StepsBlockSchema>;
export type StatsBlock = z.infer<typeof StatsBlockSchema>;
export type TestimonialsBlock = z.infer<typeof TestimonialsBlockSchema>;
export type FaqBlock = z.infer<typeof FaqBlockSchema>;
export type TeamBlock = z.infer<typeof TeamBlockSchema>;
export type LogoStripBlock = z.infer<typeof LogoStripBlockSchema>;
export type MenuListBlock = z.infer<typeof MenuListBlockSchema>;
export type OpeningHoursBlock = z.infer<typeof OpeningHoursBlockSchema>;
export type MapLocationBlock = z.infer<typeof MapLocationBlockSchema>;
export type PricingTableBlock = z.infer<typeof PricingTableBlockSchema>;
export type BookingFormBlock = z.infer<typeof BookingFormBlockSchema>;
export type VideoSectionBlock = z.infer<typeof VideoSectionBlockSchema>;
export type AnnouncementBarBlock = z.infer<typeof AnnouncementBarBlockSchema>;
export type ProductDetailBlock = z.infer<typeof ProductDetailBlockSchema>;
export type CartBlock = z.infer<typeof CartBlockSchema>;
export type CheckoutFormBlock = z.infer<typeof CheckoutFormBlockSchema>;
export type OrderConfirmationBlock = z.infer<typeof OrderConfirmationBlockSchema>;
export type Page = z.infer<typeof PageSchema>;
export type Socket = z.infer<typeof SocketSchema>;
export type Touched = z.infer<typeof TouchedSchema>;
export type SeedMeta = z.infer<typeof SeedMetaSchema>;
export type ColorSystem = z.infer<typeof ColorSystemSchema>;
export type PhotoRef = z.infer<typeof PhotoRefSchema>;
export type DesignDoc = z.infer<typeof DesignDocSchema>;

export type ParseDesignDocResult =
  | { ok: true; doc: DesignDoc }
  | { ok: false; errors: string[] };

/** Migrate a v1 DesignDoc to v2 (Spec 4 section 0.5). */
export function migrateDesignDocV1ToV2(v1: z.infer<typeof DesignDocV1Schema>): DesignDoc {
  const nearestLook =
    v1.tokens.gradient.enabled || v1.tokens.typography.headingWeight >= 700
      ? 'boldExpressive'
      : v1.tokens.layout.headerStyle === 'solid'
        ? 'calmProfessional'
        : v1.tokens.shape.radius >= 16
          ? 'warmFriendly'
          : 'cleanMinimal';
  const harmony: ColourHarmonyId =
    nearestLook === 'boldExpressive'
      ? 'lively'
      : nearestLook === 'calmProfessional'
        ? 'balanced'
        : 'calm';
  return {
    ...v1,
    v: 2,
    tokens: {
      ...v1.tokens,
      harmony,
      scheme: 'light',
      manual: [],
      link: { gradient: true },
    },
    colorSystem: {
      look: nearestLook,
      mainSource: 'look',
      harmony: harmony === 'lively' ? 'complement' : harmony === 'balanced' ? 'triad' : 'analogous',
      scheme: 'light',
      manual: [],
      linkGradient: true,
    },
    plan: null,
    photos: [],
  };
}

export function parseDesignDoc(input: unknown): ParseDesignDocResult {
  if (
    input &&
    typeof input === 'object' &&
    'v' in input &&
    (input as { v: unknown }).v === 1
  ) {
    const v1Parsed = DesignDocV1Schema.safeParse(input);
    if (!v1Parsed.success) {
      return {
        ok: false,
        errors: v1Parsed.error.issues.map((issue) => {
          const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
          return `${path}: ${issue.message}`;
        }),
      };
    }
    const migrated = migrateDesignDocV1ToV2(v1Parsed.data);
    const v2Check = DesignDocSchema.safeParse(migrated);
    if (v2Check.success) return { ok: true, doc: v2Check.data };
    return {
      ok: false,
      errors: v2Check.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
        return `${path}: ${issue.message}`;
      }),
    };
  }

  const result = DesignDocSchema.safeParse(input);
  if (result.success) {
    return { ok: true, doc: result.data };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `${path}: ${issue.message}`;
  });
  return { ok: false, errors };
}
