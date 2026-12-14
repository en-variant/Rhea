'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { PreviewComponent } from '@/lib/schemas';
import type { PreviewProps } from './examples/types';
import { RheaIllusionLoader } from '@/components/RheaIllusionLoader';

function ExampleLoading() {
  return (
    <RheaIllusionLoader
      variant="inline"
      label="Loading site example…"
      className="min-h-[18rem] p-6"
    />
  );
}

const NavPreview = dynamic<PreviewProps>(() => import('./examples/Nav').then((module) => module.Nav), { loading: ExampleLoading });
const FormPreview = dynamic<PreviewProps>(() => import('./examples/Form').then((module) => module.Form), { loading: ExampleLoading });
const PageTabsPreview = dynamic<PreviewProps>(() => import('./examples/PageTabs').then((module) => module.PageTabs), { loading: ExampleLoading });
const BlogPreview = dynamic<PreviewProps>(() => import('./examples/Blog').then((module) => module.Blog), { loading: ExampleLoading });
const ShopPreview = dynamic<PreviewProps>(() => import('./examples/Shop').then((module) => module.Shop), { loading: ExampleLoading });
const HeroPreview = dynamic<PreviewProps>(() => import('./examples/Hero').then((module) => module.Hero), { loading: ExampleLoading });

export const previewRegistry: Record<PreviewComponent, ComponentType<PreviewProps>> = {
  nav: NavPreview,
  form: FormPreview,
  pageTabs: PageTabsPreview,
  blog: BlogPreview,
  shop: ShopPreview,
  hero: HeroPreview,
};

export const registeredPreviewComponents = Object.keys(previewRegistry) as PreviewComponent[];
