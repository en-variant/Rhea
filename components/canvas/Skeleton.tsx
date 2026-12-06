'use client';

export function SkeletonLine({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block h-2 rounded-sm bg-neutral-300 ${className}`} />;
}

export function SkeletonBox({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block rounded-sm bg-neutral-200 ${className}`} />;
}
