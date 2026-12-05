import type { ComponentType } from 'react';
import type { PreviewComponent } from '@/lib/schemas';
import { Nav } from './examples/Nav';
import { Form } from './examples/Form';
import { PageTabs } from './examples/PageTabs';
import { Blog } from './examples/Blog';
import { Shop } from './examples/Shop';
import { Hero } from './examples/Hero';
import type { PreviewProps } from './examples/types';


export const previewRegistry: Record<PreviewComponent, ComponentType<PreviewProps>> = {
  nav: Nav,
  form: Form,
  pageTabs: PageTabs,
  blog: Blog,
  shop: Shop,
  hero: Hero,
};

export const registeredPreviewComponents = Object.keys(previewRegistry) as PreviewComponent[];
