import { ArrowUpRight } from 'lucide-react';

/** Original, grayscale editorial illustration. No client imagery or chosen palette. */
export function Picture({ variant = 'landscape', className = '', label = 'Illustrative image' }: {
  variant?: 'landscape' | 'architecture' | 'product';
  className?: string;
  label?: string;
}) {
  return (
    <svg viewBox="0 0 240 144" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}
      className={`block w-full overflow-hidden rounded-lg bg-neutral-200 ${className}`}>
      <rect width="240" height="144" fill="#e5e5e5" />
      {variant === 'product' ? <>
        <ellipse cx="120" cy="120" rx="84" ry="10" fill="#d4d4d4" />
        <path d="M86 32h68l10 82H76z" fill="#a3a3a3" />
        <path d="M104 32v-9h32v9" fill="none" stroke="#525252" strokeWidth="4" />
        <path d="M87 61h66v30H87z" fill="#f5f5f5" />
        <path d="M106 73h28M112 80h16" stroke="#737373" strokeWidth="2" />
      </> : variant === 'architecture' ? <>
        <path d="M0 115 70 22 144 22 240 115v29H0z" fill="#bdbdbd" />
        <path d="M70 22v122M144 22v122M28 82h184" stroke="#fafafa" strokeWidth="2" />
        <path d="M92 44h31v100H92zM157 70h35v74h-35z" fill="#737373" />
        <path d="M0 126h240" stroke="#737373" strokeWidth="2" />
      </> : <>
        <circle cx="178" cy="43" r="22" fill="#fafafa" />
        <path d="M0 104 54 54 102 106 153 65 240 116v28H0z" fill="#a3a3a3" />
        <path d="M0 126 83 86 143 124 191 100 240 128v16H0z" fill="#737373" />
        <path d="M0 139 84 117 128 137 208 117 240 134v10H0z" fill="#525252" />
      </>}
    </svg>
  );
}

export function BrowserBar() {
  return (
    <div className="flex items-center gap-2 border-b border-neutral-200 bg-white px-3 py-2" aria-hidden="true">
      <span className="flex gap-1">{[0, 1, 2].map((n) => <span key={n} className="size-1.5 rounded-full bg-neutral-400" />)}</span>
      <span className="mx-auto rounded-full bg-neutral-100 px-4 py-1 text-[9px] tracking-wide text-neutral-600">example.test</span>
      <ArrowUpRight className="size-3 text-neutral-400" />
    </div>
  );
}
