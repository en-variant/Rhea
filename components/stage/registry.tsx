import type { ComponentType } from 'react';
import type { PreviewComponent } from '@/lib/schemas';
import { Nav, type PreviewProps } from './examples/Nav';

function PendingExample({ props }: PreviewProps) {
  return <div className="min-h-24 border border-dashed border-neutral-300 bg-[#f7f5ef] p-3 text-sm text-neutral-700">Example preview for {String(props.variant ?? 'this option')}</div>;
}

export const previewRegistry: Record<PreviewComponent, ComponentType<PreviewProps>> = {
  nav: Nav,
  form: PendingExample,
  pageTabs: PendingExample,
  blog: PendingExample,
  shop: PendingExample,
  hero: PendingExample,
};

export const registeredPreviewComponents = Object.keys(previewRegistry) as PreviewComponent[];
