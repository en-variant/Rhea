'use client';

import { memo } from 'react';
import type { Block } from '@/lib/studio/schema';
import { AboutBioBlock } from './AboutBioBlock';
import { AnnouncementBarBlock } from './AnnouncementBarBlock';
import { BlogListBlock } from './BlogListBlock';
import { BookingFormBlock } from './BookingFormBlock';
import { CardGridBlock } from './CardGridBlock';
import { CartBlock } from './CartBlock';
import { CheckoutFormBlock } from './CheckoutFormBlock';
import { ContactFormBlock } from './ContactFormBlock';
import { CtaBannerBlock } from './CtaBannerBlock';
import { FaqBlock } from './FaqBlock';
import { FeaturesBlock } from './FeaturesBlock';
import { FooterBlock } from './FooterBlock';
import { GalleryBlock } from './GalleryBlock';
import { HeaderBlock } from './HeaderBlock';
import { HeroBlock } from './HeroBlock';
import { LoginFormBlock } from './LoginFormBlock';
import { LogoStripBlock } from './LogoStripBlock';
import { MapLocationBlock } from './MapLocationBlock';
import { MenuListBlock } from './MenuListBlock';
import { NewsletterBlock } from './NewsletterBlock';
import { OpeningHoursBlock } from './OpeningHoursBlock';
import { OrderConfirmationBlock } from './OrderConfirmationBlock';
import { PricingTableBlock } from './PricingTableBlock';
import { ProductDetailBlock } from './ProductDetailBlock';
import { RegisterFormBlock } from './RegisterFormBlock';
import { ShopGridBlock } from './ShopGridBlock';
import { StatsBlock } from './StatsBlock';
import { StepsBlock } from './StepsBlock';
import { TeamBlock } from './TeamBlock';
import { TestimonialsBlock } from './TestimonialsBlock';
import { TextBlock } from './TextBlock';
import { VideoSectionBlock } from './VideoSectionBlock';
import type { BlockRenderContext } from './types';

interface Props {
  block: Block;
  context: BlockRenderContext;
}

export const BlockRenderer = memo(function BlockRenderer({ block, context }: Props) {
  switch (block.type) {
    case 'header':
      return <HeaderBlock block={block} context={context} />;
    case 'hero':
      return <HeroBlock block={block} context={context} />;
    case 'text':
      return <TextBlock block={block} context={context} />;
    case 'features':
      return <FeaturesBlock block={block} context={context} />;
    case 'contactForm':
      return <ContactFormBlock block={block} context={context} />;
    case 'loginForm':
      return <LoginFormBlock block={block} context={context} />;
    case 'footer':
      return <FooterBlock block={block} context={context} />;
    case 'registerForm':
      return <RegisterFormBlock block={block} context={context} />;
    case 'newsletter':
      return <NewsletterBlock block={block} context={context} />;
    case 'ctaBanner':
      return <CtaBannerBlock block={block} context={context} />;
    case 'gallery':
      return <GalleryBlock block={block} context={context} />;
    case 'blogList':
      return <BlogListBlock block={block} context={context} />;
    case 'shopGrid':
      return <ShopGridBlock block={block} context={context} />;
    case 'aboutBio':
      return <AboutBioBlock block={block} context={context} />;
    case 'cardGrid':
      return <CardGridBlock block={block} context={context} />;
    case 'steps':
      return <StepsBlock block={block} context={context} />;
    case 'stats':
      return <StatsBlock block={block} context={context} />;
    case 'testimonials':
      return <TestimonialsBlock block={block} context={context} />;
    case 'faq':
      return <FaqBlock block={block} context={context} />;
    case 'team':
      return <TeamBlock block={block} context={context} />;
    case 'logoStrip':
      return <LogoStripBlock block={block} context={context} />;
    case 'menuList':
      return <MenuListBlock block={block} context={context} />;
    case 'openingHours':
      return <OpeningHoursBlock block={block} context={context} />;
    case 'mapLocation':
      return <MapLocationBlock block={block} context={context} />;
    case 'pricingTable':
      return <PricingTableBlock block={block} context={context} />;
    case 'bookingForm':
      return <BookingFormBlock block={block} context={context} />;
    case 'videoSection':
      return <VideoSectionBlock block={block} context={context} />;
    case 'announcementBar':
      return <AnnouncementBarBlock block={block} context={context} />;
    case 'productDetail':
      return <ProductDetailBlock block={block} context={context} />;
    case 'cart':
      return <CartBlock block={block} context={context} />;
    case 'checkoutForm':
      return <CheckoutFormBlock block={block} context={context} />;
    case 'orderConfirmation':
      return <OrderConfirmationBlock block={block} context={context} />;
  }
});
