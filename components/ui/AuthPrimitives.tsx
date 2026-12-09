'use client';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-cream hover:bg-forestDeep border border-forest',
  secondary:
    'bg-cream text-forestDeep border border-forest/25 hover:border-forest hover:bg-creamSoft/60',
  ghost:
    'bg-transparent text-forestDeep border border-transparent hover:bg-forest/5',
  danger:
    'bg-[#B8432F] text-cream border border-[#B8432F] hover:bg-[#993524]',
};

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-60 cursor-pointer ${BUTTON_VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'cream' | 'soft' | 'forest';
  children: ReactNode;
}

const CARD_TONES = {
  cream: 'paper-card border border-forest/15 bg-cream text-forestDeep',
  soft: 'border border-forest/15 bg-creamSoft/70 text-forestDeep',
  forest: 'border border-forestDeep bg-forestDeep text-cream',
} as const;

export function Card({
  tone = 'cream',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-2xl p-6 shadow-sm ${CARD_TONES[tone]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
