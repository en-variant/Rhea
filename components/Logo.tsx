// components/Logo.tsx - Rhea Notebook final logo
import * as React from "react";
import { gsap } from "gsap";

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
  const svgRef = React.useRef<SVGSVGElement>(null);
  const c = C[variant];
  const w = Math.max(120, width);

  React.useEffect(() => {
    const svg = svgRef.current;
    const mediaQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    if (!svg || mediaQuery?.matches) return;

    const context = gsap.context(() => {
      const left = svg.querySelectorAll<SVGPathElement>(".logo-bracket-left");
      const right = svg.querySelectorAll<SVGPathElement>(".logo-bracket-right");
      const letters = svg.querySelectorAll<SVGGElement>(".logo-letter");
      const dot = svg.querySelectorAll<SVGCircleElement>(".logo-dot");
      const shine = svg.querySelectorAll<SVGRectElement>(".logo-shine");
      const timeline = gsap.timeline({ defaults: { ease: "expo.out" } });

      timeline
        .from(left, { x: -30, opacity: 0, duration: 0.7 })
        .from(right, { x: 30, opacity: 0, duration: 0.7 }, "<")
        .from(letters, { y: 24, opacity: 0, duration: 0.9, stagger: 0.05 }, "-=0.4")
        .from(dot, { y: -36, opacity: 0, duration: 0.8, ease: "bounce.out" }, "-=0.3")
        .fromTo(shine, { x: -80, opacity: 0 }, { x: 260, opacity: 0.32, duration: 0.8, ease: "power2.inOut", clearProps: "opacity" }, "-=0.2");
    }, svg);

    return () => context.revert();
  }, [variant, width]);

  return (
    <svg
      ref={svgRef}
      data-logo-root
      className={className}
      width={w}
      height={(w * 150) / 370}
      viewBox="0 0 370 150"
      role="img"
      aria-label={title}
      style={{ display: "block", overflow: "visible" }}
    >
      <path className="logo-bracket-left" d="M40 40L16 70L40 100" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <g className="logo-letters" clipPath={`url(#rhea-logo-clip-${variant}-${w})`}>
        <defs>
          <clipPath id={`rhea-logo-clip-${variant}-${w}`}>
            <rect x="52" y="18" width="218" height="96" rx="4" />
          </clipPath>
        </defs>
        {[
          { letter: "R", x: 58 },
          { letter: "h", x: 108 },
          { letter: "e", x: 158 },
          { letter: "a", x: 208 },
        ].map(({ letter, x }) => (
          <text
            key={letter}
            className="logo-letter"
            x={x}
            y="100"
            fontFamily="var(--font-fraunces, Fraunces), Georgia, serif"
            fontWeight={600}
            fontSize="92"
            fill={c.word}
          >
            {letter}
          </text>
        ))}
      </g>
      <path d="M286 106C300 86 306 60 316 38" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" />
      <circle className="logo-dot" cx="316" cy="38" r="6.5" fill={c.bead} />
      <path className="logo-bracket-right" d="M330 40L354 70L330 100" fill="none" stroke={c.bracket} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <rect className="logo-shine" x="52" y="22" width="32" height="88" rx="16" fill="#ffffff" opacity="0" transform="skewX(-14)" />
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
