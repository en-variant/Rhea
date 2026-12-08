'use client';

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Download, Plus, LoaderCircle } from 'lucide-react';
import Link from 'next/link';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonIcon = 'arrow-right' | 'download' | 'plus' | 'back' | null;
interface SharedProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ButtonIcon;
  iconPosition?: 'end' | 'start';
  loading?: boolean;
  children: ReactNode;
  className?: string;
}
export type ButtonProps = SharedProps & ButtonHTMLAttributes<HTMLButtonElement>;

const icons = { 'arrow-right': ArrowRight, download: Download, plus: Plus, back: ArrowLeft };
const classes: Record<ButtonVariant, string> = {
  primary: 'border border-forest bg-forest text-cream hover:bg-forestDeep hover:border-forestDeep',
  secondary: 'border border-forest/30 bg-transparent text-forestDeep hover:border-forest/60 hover:bg-forest/5',
  ghost: 'border border-transparent bg-transparent text-forestDeep hover:bg-forest/5',
};
const sizes: Record<ButtonSize, string> = { sm: 'min-h-9 px-3 text-xs', md: 'min-h-11 px-4 text-sm', lg: 'min-h-12 px-5 text-base' };
const textSizes = new Set(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl', 'text-2xl', 'text-3xl', 'text-4xl', 'text-5xl', 'text-6xl', 'text-7xl', 'text-8xl', 'text-9xl']);

function resolveVariantClasses(variant: ButtonVariant, custom: string) {
  const customUtilities = custom.split(/\s+/).map((utility) => utility.split(':').at(-1) ?? utility);
  return classes[variant].split(' ').filter((utility) => {
    const core = utility.split(':').at(-1) ?? utility;
    if (core.startsWith('bg-') && customUtilities.some((candidate) => candidate.startsWith('bg-'))) return false;
    if ((core === 'border' || core.startsWith('border-')) && customUtilities.some((candidate) => candidate === 'border' || candidate.startsWith('border-'))) return false;
    if (core.startsWith('text-') && !textSizes.has(core) && customUtilities.some((candidate) => candidate.startsWith('text-') && !textSizes.has(candidate))) return false;
    return true;
  }).join(' ');
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = 'secondary', size = 'md', icon = null, iconPosition = 'end', loading = false, disabled, children, className = '', type = 'button', ...props }, ref) {
  const Icon = loading ? LoaderCircle : icon ? icons[icon] : null;
  return <button ref={ref} type={type} disabled={disabled || loading} className={`group inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-[background-color,border-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100 active:scale-[0.98] motion-reduce:transition-none ${resolveVariantClasses(variant, className)} ${sizes[size]} ${className}`} {...props}>
    {Icon && iconPosition === 'start' && <Icon aria-hidden="true" className={`size-4 ${loading ? '' : icon === 'arrow-right' ? 'transition-transform duration-150 group-hover:translate-x-[3px]' : ''}`} />}
    {children}
    {Icon && iconPosition === 'end' && <Icon aria-hidden="true" className={`size-4 ${loading ? '' : icon === 'arrow-right' ? 'transition-transform duration-150 group-hover:translate-x-[3px]' : ''}`} />}
  </button>;
});

export function ButtonLink({ href, children, variant = 'secondary', size = 'md', icon = null, className = '' }: SharedProps & { href: string }) {
  const Icon = icon ? icons[icon] : null;
  return <Link href={href} className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-[background-color,border-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest motion-reduce:transition-none ${resolveVariantClasses(variant, className)} ${sizes[size]} ${className}`}>
    {Icon && icon === 'back' && <Icon aria-hidden="true" className="size-4" />}{children}{Icon && icon !== 'back' && <Icon aria-hidden="true" className="size-4" />}
  </Link>;
}
