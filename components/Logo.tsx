// components/Logo.tsx - Rhea Notebook final logo
import * as React from "react";

type Props = {
  variant?: "dark" | "light";
  width?: number;
  className?: string;
  title?: string;
};

const C = {
  dark: { word: "#f1ecd9", bracket: "#d9654a", sub: "#cfd8c8", bead: "#f1ecd9" },
  light: { word: "#1f4d38", bracket: "#d9654a", sub: "#b5452b", bead: "#d9654a" },
} as const;

export function Logo({
  variant = "dark",
  width = 180,
  className,
  title = "Rhea Notebook",
}: Props) {
  const c = C[variant];
  const w = Math.max(120, width);
  return (
    <svg
      className={className}
      width={w}
      height={(w * 150) / 370}
      viewBox="0 0 370 150"
      role="img"
      aria-label={title}
      style={{ display: "block", overflow: "visible" }}
    >
      <path d="M40 40L16 70L40 100" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <text x="58" y="100" fontFamily="var(--font-fraunces, Fraunces), Georgia, serif" fontWeight={600} fontSize="92" textLength="206" lengthAdjust="spacing" fill={c.word}>Rhea</text>
      <path d="M286 106C300 86 306 60 316 38" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" />
      <circle cx="316" cy="38" r="6.5" fill={c.bead} />
      <path d="M330 40L354 70L330 100" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <text x="60" y="134" fontFamily="var(--font-jetbrains-mono, 'JetBrains Mono'), ui-monospace, monospace" fontWeight={500} fontSize="15" letterSpacing="9" fill={c.sub}>NOTEBOOK</text>
    </svg>
  );
}

export function LogoIcon({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 96 96" role="img" aria-label="Rhea Notebook" style={{ display: "block" }}>
      <rect width="96" height="96" rx="22" fill="#1f4d38" />
      <path d="M33 74V24h19a14.5 14.5 0 0 1 0 29H33M51 53l17 21" fill="none" stroke="#f1ecd9" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="72" cy="26" r="7" fill="#d9654a" />
    </svg>
  );
}

export default Logo;
