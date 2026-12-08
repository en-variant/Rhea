import type { HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className = '', ...props }: CardProps) {
  return <div className={`rounded-2xl border border-forest/15 bg-white/80 ${interactive ? 'transition-[border-color,box-shadow,transform] duration-150 motion-reduce:transition-none hover:border-forest/35 hover:shadow-sm' : ''} ${className}`} {...props} />;
}
